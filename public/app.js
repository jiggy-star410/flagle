// app.js - Flagle client
(() => {
  const $ = (id) => document.getElementById(id);
  const screens = ['auth', 'home', 'search', 'game', 'result'];
  const show = (name) => {
    for (const s of screens) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  };

  let token = localStorage.getItem('flagle_token') || null;
  let me = null;
  let socket = null;
  let timebarInterval = null;
  let typingTimeout = null;
  let lastMatchWon = false;

  // ---------- Sounds (WebAudio, no files) ----------
  let audioCtx = null;
  function beep(freq, dur = 0.12, type = 'sine', gain = 0.15, when = 0) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(gain, audioCtx.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + when + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(audioCtx.currentTime + when);
      o.stop(audioCtx.currentTime + when + dur + 0.02);
    } catch {}
  }
  const sounds = {
    correct: () => { beep(660, .1); beep(880, .14, 'sine', .15, .09); },
    wrong: () => beep(180, .15, 'square', .08),
    win: () => { beep(523, .12); beep(659, .12, 'sine', .15, .12); beep(784, .25, 'sine', .15, .24); },
    lose: () => { beep(330, .18); beep(247, .3, 'sine', .12, .17); },
    found: () => beep(520, .09, 'triangle', .12),
  };

  // ---------- API helper ----------
  async function api(path, body) {
    const res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  // ---------- Auth UI ----------
  let mode = 'login';
  const setMode = (m) => {
    mode = m;
    $('tab-login').classList.toggle('active', m === 'login');
    $('tab-signup').classList.toggle('active', m === 'signup');
    $('auth-username').classList.toggle('hidden', m === 'login');
    $('auth-submit').textContent = m === 'login' ? 'Log in' : 'Sign up';
    $('auth-error').textContent = '';
  };
  $('tab-login').onclick = () => setMode('login');
  $('tab-signup').onclick = () => setMode('signup');

  $('auth-form').onsubmit = async (e) => {
    e.preventDefault();
    $('auth-error').textContent = '';
    try {
      const body = {
        email: $('auth-email').value,
        password: $('auth-password').value,
      };
      if (mode === 'signup') body.username = $('auth-username').value;
      const data = await api(mode === 'signup' ? '/api/signup' : '/api/login', body);
      onAuthed(data);
    } catch (err) {
      $('auth-error').textContent = err.message;
    }
  };

  function onAuthed({ token: t, user }) {
    token = t; me = user;
    localStorage.setItem('flagle_token', t);
    connectSocket();
    renderHome();
    show('home');
  }

  $('btn-logout').onclick = () => {
    localStorage.removeItem('flagle_token');
    token = null; me = null;
    socket?.disconnect(); socket = null;
    show('auth');
  };

  // ---------- Google Sign-In ----------
  async function initGoogle() {
    try {
      const { googleClientId } = await api('/api/config');
      if (!googleClientId) return;
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.onload = () => {
        google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (resp) => {
            try {
              const data = await api('/api/google', { credential: resp.credential });
              onAuthed(data);
            } catch (err) {
              $('auth-error').textContent = err.message;
            }
          },
        });
        google.accounts.id.renderButton($('google-btn-wrap'), {
          theme: 'filled_black', size: 'large', width: 300,
        });
      };
      document.head.appendChild(s);
    } catch {}
  }

  // ---------- Home ----------
  function renderStats() {
    $('home-username').textContent = me.username;
    $('stat-points').textContent = me.totalPoints;
    $('stat-streak').textContent = me.winStreak;
    $('stat-wins').textContent = me.matchesWon;
    $('stat-played').textContent = me.matchesPlayed;
  }

  async function renderHome() {
    renderStats();
    try {
      const { allTime, daily } = await api('/api/leaderboard');
      const fill = (el, rows, ptsKey) => {
        el.innerHTML = '';
        if (!rows.length) {
          el.innerHTML = '<li><span class="pts" style="color:var(--muted)">No games yet</span></li>';
          return;
        }
        for (const r of rows) {
          const li = document.createElement('li');
          if (r.username === me.username) li.classList.add('me');
          const name = document.createElement('span');
          name.textContent = r.username;
          const pts = document.createElement('span');
          pts.className = 'pts';
          pts.textContent = `${r[ptsKey] ?? 0} pts`;
          li.append(name, pts);
          el.appendChild(li);
        }
      };
      fill($('board-daily'), daily, 'points');
      fill($('board-alltime'), allTime, 'total_points');
    } catch {}
  }

  // ---------- Face-to-face camera (WebRTC) ----------
  let pc = null;
  let localStream = null;
  let pendingSignals = []; // signals that arrive before pc is ready

  async function startVideo(initiator) {
    if (!$('camera-on').checked) {
      socket.emit('cam_state', { on: false });
      return;
    }
    $('video-row').classList.remove('hidden');
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 }, audio: false,
      });
      $('video-local').srcObject = localStream;
      socket.emit('cam_state', { on: true });
    } catch {
      // Camera denied/unavailable: still receive opponent's video
      localStream = null;
      socket.emit('cam_state', { on: false });
    }
    pc = new RTCPeerConnection({
      iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }],
    });
    if (localStream) for (const t of localStream.getTracks()) pc.addTrack(t, localStream);
    pc.ontrack = (e) => {
      $('video-remote').srcObject = e.streams[0];
      $('remote-cam-off').classList.add('hidden');
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit('rtc_signal', { candidate: e.candidate });
    };
    if (initiator) {
      const offer = await pc.createOffer({ offerToReceiveVideo: true });
      await pc.setLocalDescription(offer);
      socket.emit('rtc_signal', { sdp: pc.localDescription });
    }
    // flush signals that arrived while getUserMedia prompt was open
    const queued = pendingSignals; pendingSignals = [];
    for (const d of queued) await handleRtcSignal(d);
  }

  async function handleRtcSignal(data) {
    try {
      if (!pc && $('camera-on').checked) {
        pendingSignals.push(data); // startVideo will flush
        return;
      }
      if (!pc) {
        // Camera off locally but opponent wants to send video: receive-only
        $('video-row').classList.remove('hidden');
        pc = new RTCPeerConnection({
          iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }],
        });
        pc.ontrack = (e) => {
          $('video-remote').srcObject = e.streams[0];
          $('remote-cam-off').classList.add('hidden');
        };
        pc.onicecandidate = (e) => {
          if (e.candidate) socket.emit('rtc_signal', { candidate: e.candidate });
        };
      }
      if (data.sdp) {
        await pc.setRemoteDescription(data.sdp);
        if (data.sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('rtc_signal', { sdp: pc.localDescription });
        }
      } else if (data.candidate) {
        await pc.addIceCandidate(data.candidate);
      }
    } catch (e) {
      console.warn('rtc', e);
    }
  }

  function stopVideo() {
    pendingSignals = [];
    pc?.close(); pc = null;
    localStream?.getTracks().forEach((t) => t.stop());
    localStream = null;
    $('video-local').srcObject = null;
    $('video-remote').srcObject = null;
    $('remote-cam-off').classList.remove('hidden');
    $('video-row').classList.add('hidden');
  }

  // ---------- Socket ----------
  function connectSocket() {
    if (socket) socket.disconnect();
    socket = io({ auth: { token } });

    socket.on('queued', () => show('search'));
    socket.on('queue_left', () => { renderHome(); show('home'); });
    socket.on('error_msg', ({ error }) => alert(error));

    socket.on('match_found', (data) => {
      sounds.found();
      $('game-you-name').textContent = data.you.username + ' (you)';
      $('game-opp-name').textContent = data.opponent.username;
      $('game-you-streak').textContent = data.you.winStreak > 0 ? `🔥 ${data.you.winStreak}` : '';
      $('score-you').textContent = '0';
      $('score-opp').textContent = '0';
      $('round-label').textContent = 'Get ready…';
      $('flag-img').src = '';
      $('round-msg').classList.add('hidden');
      $('guess-feedback').textContent = '';
      show('game');
      stopVideo();
      startVideo(data.rtcInitiator);
    });

    socket.on('rtc_signal', handleRtcSignal);
    socket.on('opponent_cam', ({ on }) => {
      if (!on) {
        $('remote-cam-off').classList.remove('hidden');
        if ($('camera-on').checked) $('video-row').classList.remove('hidden');
      }
    });

    socket.on('round_start', (d) => {
      $('round-label').textContent = d.suddenDeath ? `☠️ Sudden death — Round ${d.round}` : `Round ${d.round} of 3`;
      const diff = $('difficulty-label');
      diff.className = 'difficulty d' + d.difficulty;
      diff.textContent = d.difficulty === 1 ? 'easy' : d.difficulty === 2 ? 'medium' : 'hard';
      $('flag-img').src = d.flagUrl;
      $('flag-img').srcset = `${d.flagUrl} 1x, ${d.flagUrl2x} 2x`;
      $('round-msg').classList.add('hidden');
      $('opp-typing').classList.add('hidden');
      $('guess-feedback').textContent = '';
      $('score-you').textContent = d.scores.you;
      $('score-opp').textContent = d.scores.opponent;
      const input = $('guess-input');
      input.value = '';
      input.disabled = false;
      input.focus();
      startTimebar(d.endsAt);
    });

    socket.on('guess_result', (d) => {
      if (!d.correct) {
        sounds.wrong();
        const input = $('guess-input');
        input.classList.remove('shake');
        void input.offsetWidth;
        input.classList.add('shake');
        $('guess-feedback').textContent = d.locked
          ? `Too many wrong guesses — locked for ${Math.ceil(d.lockedForMs / 1000)}s`
          : 'Wrong! Try again.';
        input.select();
      }
    });

    socket.on('opponent_typing', ({ typing }) => {
      $('opp-typing').classList.toggle('hidden', !typing);
    });

    socket.on('opponent_wrong', () => {
      $('opp-typing').classList.add('hidden');
    });

    socket.on('round_end', (d) => {
      stopTimebar();
      $('guess-input').disabled = true;
      $('score-you').textContent = d.scores.you;
      $('score-opp').textContent = d.scores.opponent;
      const msg = $('round-msg');
      msg.classList.remove('hidden', 'win', 'lose', 'timeout');
      if (d.timeout) {
        msg.classList.add('timeout');
        msg.textContent = `⏰ Time! It was ${d.answer}`;
      } else if (d.youWon) {
        sounds.correct();
        msg.classList.add('win');
        msg.textContent = `✅ ${d.answer} — you got it!`;
      } else {
        sounds.wrong();
        msg.classList.add('lose');
        msg.textContent = `❌ Opponent got it — ${d.answer}`;
      }
    });

    socket.on('match_end', (d) => {
      stopTimebar();
      stopVideo();
      me = d.user;
      lastMatchWon = d.youWon;
      const title = $('result-title');
      title.classList.remove('win', 'lose');
      if (d.draw) {
        title.textContent = '🤝 Draw';
      } else if (d.youWon) {
        sounds.win();
        title.textContent = d.opponentLeft ? '🏆 Opponent left — you win!' : '🏆 Victory!';
        title.classList.add('win');
      } else {
        sounds.lose();
        title.textContent = '💀 Defeat';
        title.classList.add('lose');
      }
      $('result-score').textContent = `${d.scores.you} – ${d.scores.opponent}`;
      $('result-streak').textContent =
        d.youWon && me.winStreak > 1 ? `🔥 ${me.winStreak} win streak!`
        : d.youWon ? '🔥 Streak started!'
        : me.winStreak === 0 && !d.draw ? 'Streak reset' : '';
      show('result');
      // Auto-requeue on win
      if (d.youWon && $('auto-requeue').checked) {
        $('requeue-note').classList.remove('hidden');
        setTimeout(() => {
          if (!$('screen-result').classList.contains('hidden')) {
            $('requeue-note').classList.add('hidden');
            socket.emit('queue_join');
          }
        }, 2500);
      } else {
        $('requeue-note').classList.add('hidden');
      }
    });

    socket.on('connect_error', (err) => {
      if (err.message === 'auth') {
        localStorage.removeItem('flagle_token');
        token = null;
        show('auth');
      }
    });
  }

  // ---------- Timebar ----------
  function startTimebar(endsAt) {
    stopTimebar();
    const fill = $('timebar-fill');
    const total = endsAt - Date.now();
    timebarInterval = setInterval(() => {
      const left = Math.max(0, endsAt - Date.now());
      const pct = (left / total) * 100;
      fill.style.width = pct + '%';
      fill.classList.toggle('low', pct < 25);
      if (left <= 0) stopTimebar();
    }, 150);
  }
  function stopTimebar() {
    clearInterval(timebarInterval);
    timebarInterval = null;
  }

  // ---------- Game input ----------
  $('guess-form').onsubmit = (e) => {
    e.preventDefault();
    const v = $('guess-input').value.trim();
    if (!v || $('guess-input').disabled) return;
    socket.emit('guess', { text: v });
  };

  $('guess-input').addEventListener('input', () => {
    socket?.emit('typing', { typing: true });
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => socket?.emit('typing', { typing: false }), 1200);
  });

  // ---------- Nav buttons ----------
  $('btn-play').onclick = () => socket?.emit('queue_join');
  $('btn-cancel-search').onclick = () => socket?.emit('queue_leave');
  $('btn-again').onclick = () => socket?.emit('queue_join');
  $('btn-home').onclick = () => { renderHome(); show('home'); };

  // Auto-requeue preference persistence
  $('auto-requeue').checked = localStorage.getItem('flagle_requeue') === '1';
  $('auto-requeue').onchange = (e) =>
    localStorage.setItem('flagle_requeue', e.target.checked ? '1' : '0');

  // Camera preference persistence
  $('camera-on').checked = localStorage.getItem('flagle_camera') === '1';
  $('camera-on').onchange = (e) =>
    localStorage.setItem('flagle_camera', e.target.checked ? '1' : '0');

  // ---------- Boot ----------
  (async () => {
    initGoogle();
    if (token) {
      try {
        const { user } = await api('/api/me');
        me = user;
        connectSocket();
        renderHome();
        show('home');
        return;
      } catch {
        localStorage.removeItem('flagle_token');
        token = null;
      }
    }
    show('auth');
  })();
})();
