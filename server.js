// server.js - Flagle: real-time 1v1 flag duel
const http = require('http');
const path = require('path');
const express = require('express');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { stmts, publicUser, finishMatch } = require('./db');
const { isCorrect, randomByTiers, tierOf } = require('./countries');

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';

const ROUND_TIME_MS = 20000; // 20s per round
const ROUNDS_TO_WIN = 2; // best of 3
const GUESS_MIN_INTERVAL_MS = 500; // anti-spam: min gap between guesses
const SPAM_LOCK_MS = 2000; // lock after 4 rapid wrong guesses
const INTERMISSION_MS = 2500; // pause between rounds

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Auth ----------
function signToken(user) {
  return jwt.sign({ uid: user.id }, JWT_SECRET, { expiresIn: '30d' });
}

function sanitizeUsername(name) {
  return String(name || '').trim().replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16);
}

app.post('/api/signup', async (req, res) => {
  try {
    const { email, username, password } = req.body || {};
    const uname = sanitizeUsername(username);
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return res.status(400).json({ error: 'Valid email required' });
    if (uname.length < 3)
      return res.status(400).json({ error: 'Username must be 3-16 chars (letters, numbers, _)' });
    if (!password || password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    if (stmts.byEmail.get(email.toLowerCase()))
      return res.status(409).json({ error: 'Email already registered' });
    if (stmts.byUsername.get(uname))
      return res.status(409).json({ error: 'Username taken' });
    const hash = await bcrypt.hash(password, 10);
    const info = stmts.createUser.run(email.toLowerCase(), uname, hash);
    const user = stmts.byId.get(info.lastInsertRowid);
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Signup failed' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const user = stmts.byEmail.get(String(email || '').toLowerCase());
    if (!user || !user.password_hash)
      return res.status(401).json({ error: 'Invalid email or password' });
    const ok = await bcrypt.compare(String(password || ''), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Google Sign-In: client sends the ID token from Google Identity Services.
// Verified server-side against Google's tokeninfo endpoint.
app.post('/api/google', async (req, res) => {
  try {
    if (!GOOGLE_CLIENT_ID)
      return res.status(501).json({ error: 'Google login not configured' });
    const { credential, username } = req.body || {};
    if (!credential) return res.status(400).json({ error: 'Missing credential' });
    const r = await fetch(
      'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential)
    );
    if (!r.ok) return res.status(401).json({ error: 'Invalid Google token' });
    const info = await r.json();
    if (info.aud !== GOOGLE_CLIENT_ID)
      return res.status(401).json({ error: 'Token audience mismatch' });
    let user = stmts.byGoogleId.get(info.sub);
    if (!user && info.email) {
      // Link existing email account
      const existing = stmts.byEmail.get(info.email.toLowerCase());
      if (existing) {
        stmts.linkGoogle.run(info.sub, existing.id);
        user = stmts.byId.get(existing.id);
      }
    }
    if (!user) {
      let uname = sanitizeUsername(username || (info.email || 'player').split('@')[0]);
      if (uname.length < 3) uname = 'player';
      let candidate = uname;
      let n = 0;
      while (stmts.byUsername.get(candidate)) {
        n += 1;
        candidate = uname.slice(0, 12) + Math.floor(Math.random() * 10000);
        if (n > 20) return res.status(500).json({ error: 'Could not allocate username' });
      }
      const ins = stmts.createGoogleUser.run(
        (info.email || '').toLowerCase() || null, info.sub, candidate
      );
      user = stmts.byId.get(ins.lastInsertRowid);
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Google login failed' });
  }
});

app.get('/api/me', (req, res) => {
  const user = userFromAuthHeader(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  res.json({ user: publicUser(user) });
});

app.get('/api/leaderboard', (req, res) => {
  res.json({ allTime: stmts.allTimeBoard.all(), daily: stmts.dailyBoard.all() });
});

app.get('/api/config', (req, res) => {
  res.json({ googleClientId: GOOGLE_CLIENT_ID });
});

function userFromAuthHeader(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return null;
  try {
    const { uid } = jwt.verify(token, JWT_SECRET);
    return stmts.byId.get(uid);
  } catch {
    return null;
  }
}

// ---------- Real-time game ----------
// queue: sockets waiting for an opponent
let queue = [];
// userId -> socket currently in queue or match (prevents double-login play)
const activeUsers = new Map();

io.use((socket, next) => {
  try {
    const { uid } = jwt.verify(socket.handshake.auth?.token || '', JWT_SECRET);
    const user = stmts.byId.get(uid);
    if (!user) return next(new Error('auth'));
    socket.data.user = user;
    next();
  } catch {
    next(new Error('auth'));
  }
});

class Match {
  constructor(s1, s2) {
    this.id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.players = [s1, s2]; // sockets
    this.scores = [0, 0];
    this.round = 0;
    // Difficulty ramps up: round 1 easy, round 2 medium, round 3 hard,
    // sudden death (rounds 4-5) hard
    this.flags = randomByTiers([1, 2, 3, 3, 3]);
    this.roundActive = false;
    this.roundTimer = null;
    this.nextTimer = null;
    this.guessMeta = new Map(); // socket.id -> {last, wrongBurst, lockedUntil}
    this.finished = false;
    for (const s of this.players) {
      s.data.match = this;
      this.guessMeta.set(s.id, { last: 0, wrongBurst: 0, lockedUntil: 0 });
    }
  }

  opponentOf(sock) {
    return this.players[0] === sock ? this.players[1] : this.players[0];
  }

  start() {
    const [a, b] = this.players;
    const payload = (me, opp, initiator) => ({
      matchId: this.id,
      you: publicUser(me.data.user),
      opponent: publicUser(opp.data.user),
      roundsToWin: ROUNDS_TO_WIN,
      roundTimeMs: ROUND_TIME_MS,
      rtcInitiator: initiator, // this side creates the WebRTC offer
    });
    a.emit('match_found', payload(a, b, true));
    b.emit('match_found', payload(b, a, false));
    this.nextTimer = setTimeout(() => this.startRound(), 1500);
  }

  startRound() {
    if (this.finished) return;
    this.round += 1;
    this.roundActive = true;
    this.currentFlag = this.flags[this.round - 1];
    // refresh spam counters each round
    for (const meta of this.guessMeta.values()) {
      meta.wrongBurst = 0;
      meta.lockedUntil = 0;
    }
    const suddenDeath = this.round > 3;
    for (const s of this.players) {
      s.emit('round_start', {
        round: this.round,
        suddenDeath,
        difficulty: tierOf(this.currentFlag), // 1 easy, 2 medium, 3 hard
        flagUrl: `https://flagcdn.com/w320/${this.currentFlag.code}.png`,
        flagUrl2x: `https://flagcdn.com/w640/${this.currentFlag.code}.png`,
        scores: this.scoresFor(s),
        endsAt: Date.now() + ROUND_TIME_MS,
      });
    }
    this.roundTimer = setTimeout(() => this.endRound(null), ROUND_TIME_MS);
  }

  scoresFor(sock) {
    const i = this.players.indexOf(sock);
    return { you: this.scores[i], opponent: this.scores[1 - i] };
  }

  handleGuess(sock, guess) {
    if (this.finished || !this.roundActive) return;
    const meta = this.guessMeta.get(sock.id);
    const now = Date.now();
    if (now < meta.lockedUntil) {
      sock.emit('guess_result', { correct: false, locked: true, lockedForMs: meta.lockedUntil - now });
      return;
    }
    if (now - meta.last < GUESS_MIN_INTERVAL_MS) return; // silently drop spam
    meta.last = now;

    const text = String(guess || '').slice(0, 60);
    if (isCorrect(text, this.currentFlag.code)) {
      meta.wrongBurst = 0;
      this.endRound(sock);
    } else {
      meta.wrongBurst += 1;
      let lockedForMs = 0;
      if (meta.wrongBurst >= 4) {
        meta.lockedUntil = now + SPAM_LOCK_MS;
        meta.wrongBurst = 0;
        lockedForMs = SPAM_LOCK_MS;
      }
      sock.emit('guess_result', { correct: false, locked: lockedForMs > 0, lockedForMs });
      this.opponentOf(sock).emit('opponent_wrong');
    }
  }

  handleTyping(sock, isTyping) {
    if (this.finished) return;
    this.opponentOf(sock).emit('opponent_typing', { typing: !!isTyping });
  }

  endRound(winnerSock) {
    if (!this.roundActive || this.finished) return;
    this.roundActive = false;
    clearTimeout(this.roundTimer);

    let winnerIdx = -1;
    if (winnerSock) {
      winnerIdx = this.players.indexOf(winnerSock);
      this.scores[winnerIdx] += 1;
    }
    for (const s of this.players) {
      const i = this.players.indexOf(s);
      s.emit('round_end', {
        round: this.round,
        youWon: winnerIdx === i,
        timeout: winnerIdx === -1,
        answer: this.currentFlag.name,
        scores: this.scoresFor(s),
      });
    }

    const [s1, s2] = this.scores;
    const decided = s1 >= ROUNDS_TO_WIN || s2 >= ROUNDS_TO_WIN;
    // After 3 rounds: if tied (1-1 after timeouts, 0-0, etc) go sudden death.
    // Sudden death capped at round 5; still tied -> draw.
    const outOfRounds = this.round >= this.flags.length;
    if (decided || (this.round >= 3 && s1 !== s2) || outOfRounds) {
      this.nextTimer = setTimeout(() => this.finish(), INTERMISSION_MS);
    } else {
      this.nextTimer = setTimeout(() => this.startRound(), INTERMISSION_MS);
    }
  }

  finish(abandonedBy = null) {
    if (this.finished) return;
    this.finished = true;
    clearTimeout(this.roundTimer);
    clearTimeout(this.nextTimer);

    const [a, b] = this.players;
    let winnerIdx = -1;
    if (abandonedBy) {
      winnerIdx = this.players.indexOf(this.opponentOf(abandonedBy));
    } else if (this.scores[0] !== this.scores[1]) {
      winnerIdx = this.scores[0] > this.scores[1] ? 0 : 1;
    }

    const winnerId = winnerIdx === -1 ? null : this.players[winnerIdx].data.user.id;
    finishMatch(a.data.user.id, b.data.user.id, winnerId, this.scores[0], this.scores[1]);

    for (const s of this.players) {
      const i = this.players.indexOf(s);
      const fresh = stmts.byId.get(s.data.user.id);
      s.data.user = fresh;
      s.data.match = null;
      s.emit('match_end', {
        youWon: winnerIdx === i,
        draw: winnerIdx === -1,
        opponentLeft: abandonedBy ? abandonedBy !== s : false,
        scores: this.scoresFor(s),
        user: publicUser(fresh),
      });
      if (abandonedBy !== s) activeUsers.delete(s.data.user.id);
      else activeUsers.delete(abandonedBy.data.user.id);
    }
  }
}

function tryPair() {
  // Drop disconnected sockets from the queue
  queue = queue.filter((s) => s.connected);
  while (queue.length >= 2) {
    const a = queue.shift();
    const b = queue.shift();
    if (a.data.user.id === b.data.user.id) {
      // same account twice: keep one in queue
      queue.unshift(b);
      if (queue.length < 2) { queue.unshift(a); return; }
      continue;
    }
    new Match(a, b).start();
  }
}

io.on('connection', (socket) => {
  const user = socket.data.user;

  socket.on('queue_join', () => {
    if (socket.data.match) return;
    if (queue.includes(socket)) return;
    const existing = activeUsers.get(user.id);
    if (existing && existing !== socket && existing.connected) {
      socket.emit('error_msg', { error: 'You are already playing in another tab.' });
      return;
    }
    activeUsers.set(user.id, socket);
    // refresh user stats before match
    socket.data.user = stmts.byId.get(user.id);
    queue.push(socket);
    socket.emit('queued');
    tryPair();
  });

  socket.on('queue_leave', () => {
    queue = queue.filter((s) => s !== socket);
    if (!socket.data.match) activeUsers.delete(user.id);
    socket.emit('queue_left');
  });

  socket.on('guess', ({ text } = {}) => {
    socket.data.match?.handleGuess(socket, text);
  });

  socket.on('typing', ({ typing } = {}) => {
    socket.data.match?.handleTyping(socket, typing);
  });

  // WebRTC signaling relay (camera face-to-face): forward offers/answers/ICE
  // candidates to the current opponent only
  socket.on('rtc_signal', (data = {}) => {
    const match = socket.data.match;
    if (!match || match.finished) return;
    match.opponentOf(socket).emit('rtc_signal', data);
  });

  socket.on('cam_state', ({ on } = {}) => {
    const match = socket.data.match;
    if (!match || match.finished) return;
    match.opponentOf(socket).emit('opponent_cam', { on: !!on });
  });

  socket.on('disconnect', () => {
    queue = queue.filter((s) => s !== socket);
    if (socket.data.match) socket.data.match.finish(socket);
    if (activeUsers.get(user.id) === socket) activeUsers.delete(user.id);
  });
});

server.listen(PORT, () => console.log(`Flagle listening on :${PORT}`));
