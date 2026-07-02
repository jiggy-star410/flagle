// db.js - SQLite persistence layer for Flagle
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'flagle.db');
const db = new Database(DB_PATH);
try {
  db.pragma('journal_mode = WAL');
} catch {
  // Some filesystems don't support WAL; fall back
  try { db.pragma('journal_mode = TRUNCATE'); } catch {}
}

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE,
  google_id TEXT UNIQUE,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  total_points INTEGER NOT NULL DEFAULT 0,
  win_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  matches_played INTEGER NOT NULL DEFAULT 0,
  matches_won INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  p1_id INTEGER NOT NULL,
  p2_id INTEGER NOT NULL,
  winner_id INTEGER,
  p1_points INTEGER NOT NULL DEFAULT 0,
  p2_points INTEGER NOT NULL DEFAULT 0,
  finished_at TEXT NOT NULL DEFAULT (datetime('now')),
  day TEXT NOT NULL DEFAULT (date('now'))
);
CREATE INDEX IF NOT EXISTS idx_matches_day ON matches(day);
`);

const stmts = {
  createUser: db.prepare(
    'INSERT INTO users (email, username, password_hash) VALUES (?, ?, ?)'
  ),
  createGoogleUser: db.prepare(
    'INSERT INTO users (email, google_id, username) VALUES (?, ?, ?)'
  ),
  byEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  byGoogleId: db.prepare('SELECT * FROM users WHERE google_id = ?'),
  byUsername: db.prepare('SELECT * FROM users WHERE username = ?'),
  byId: db.prepare('SELECT * FROM users WHERE id = ?'),
  linkGoogle: db.prepare('UPDATE users SET google_id = ? WHERE id = ?'),
  recordMatch: db.prepare(
    'INSERT INTO matches (p1_id, p2_id, winner_id, p1_points, p2_points) VALUES (?, ?, ?, ?, ?)'
  ),
  applyWin: db.prepare(`
    UPDATE users SET
      total_points = total_points + ?,
      matches_played = matches_played + 1,
      matches_won = matches_won + 1,
      win_streak = win_streak + 1,
      best_streak = MAX(best_streak, win_streak + 1)
    WHERE id = ?`),
  applyLoss: db.prepare(`
    UPDATE users SET
      total_points = total_points + ?,
      matches_played = matches_played + 1,
      win_streak = 0
    WHERE id = ?`),
  applyDraw: db.prepare(`
    UPDATE users SET
      total_points = total_points + ?,
      matches_played = matches_played + 1
    WHERE id = ?`),
  allTimeBoard: db.prepare(`
    SELECT username, total_points, win_streak, best_streak, matches_won, matches_played
    FROM users ORDER BY total_points DESC, best_streak DESC LIMIT 20`),
  dailyBoard: db.prepare(`
    SELECT u.username,
           SUM(CASE WHEN m.p1_id = u.id THEN m.p1_points ELSE m.p2_points END) AS points,
           SUM(CASE WHEN m.winner_id = u.id THEN 1 ELSE 0 END) AS wins
    FROM matches m
    JOIN users u ON u.id IN (m.p1_id, m.p2_id)
    WHERE m.day = date('now')
    GROUP BY u.id ORDER BY points DESC, wins DESC LIMIT 20`),
};

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    totalPoints: u.total_points,
    winStreak: u.win_streak,
    bestStreak: u.best_streak,
    matchesPlayed: u.matches_played,
    matchesWon: u.matches_won,
  };
}

const finishMatch = db.transaction((p1Id, p2Id, winnerId, p1Points, p2Points) => {
  stmts.recordMatch.run(p1Id, p2Id, winnerId, p1Points, p2Points);
  if (winnerId === p1Id) {
    stmts.applyWin.run(p1Points, p1Id);
    stmts.applyLoss.run(p2Points, p2Id);
  } else if (winnerId === p2Id) {
    stmts.applyWin.run(p2Points, p2Id);
    stmts.applyLoss.run(p1Points, p1Id);
  } else {
    stmts.applyDraw.run(p1Points, p1Id);
    stmts.applyDraw.run(p2Points, p2Id);
  }
});

module.exports = { db, stmts, publicUser, finishMatch };
