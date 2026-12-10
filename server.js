require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new Database('./db.sqlite');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    real_name TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    launched INTEGER DEFAULT 0,
    launched_at TEXT
  );

  CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    giver_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    FOREIGN KEY (giver_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  );
`);

db.prepare(`INSERT OR IGNORE INTO games (id, launched) VALUES (1, 0)`).run();

// Middleware: verify JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

function requireAdmin(req, res, next) {
  if (!req.user || !req.user.isAdmin) return res.sendStatus(403);
  next();
}

// POST /register
app.post('/register', (req, res) => {
  const { username, password, realName } = req.body;

  const game = db.prepare('SELECT launched FROM games WHERE id = 1').get();
  if (game.launched) {
    return res.status(400).json({ error: 'The game has already launched. No new registrations allowed.' });
  }

  if (!username || !password || !realName) {
    return res.status(400).json({ error: 'Username, password, and real name are required.' });
  }

  try {
    const passwordHash = bcrypt.hashSync(password, 10);
    db.prepare(
      'INSERT INTO users (username, password_hash, real_name) VALUES (?, ?, ?)'
    ).run(username, passwordHash, realName);
    res.json({ message: 'Registered successfully.' });
  } catch (err) {
    res.status(400).json({ error: 'Username already exists.' });
  }
});

// POST /login
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) return res.status(401).json({ error: 'Invalid credentials.' });

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials.' });

  const token = jwt.sign(
    { userId: user.id, username: user.username, isAdmin: !!user.is_admin },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({ token, isAdmin: !!user.is_admin });
});

// GET /game-status
app.get('/game-status', (req, res) => {
  const game = db.prepare('SELECT launched FROM games WHERE id = 1').get();
  res.json({ launched: !!game.launched });
});

// POST /admin/launch
app.post('/admin/launch', authenticateToken, requireAdmin, (req, res) => {
  const users = db.prepare('SELECT id FROM users ORDER BY id').all();
  if (users.length < 2) {
    return res.status(400).json({ error: 'Need at least 2 players to launch.' });
  }

  const ids = users.map((u) => u.id);

  // Derangement: shuffle until no one gets themselves
  let receivers = shuffle([...ids]);
  let attempts = 0;
  while (receivers.some((r, i) => r === ids[i]) && attempts < 1000) {
    receivers = shuffle([...ids]);
    attempts++;
  }

  if (receivers.some((r, i) => r === ids[i])) {
    // fallback: rotate by one
    receivers = ids.slice(1).concat(ids[0]);
  }

  const insert = db.prepare('INSERT INTO assignments (giver_id, receiver_id) VALUES (?, ?)');
  const tx = db.transaction(() => {
    for (let i = 0; i < ids.length; i++) {
      insert.run(ids[i], receivers[i]);
    }
    db.prepare(`UPDATE games SET launched = 1, launched_at = CURRENT_TIMESTAMP WHERE id = 1`).run();
  });
  tx();

  res.json({ message: 'Game launched. Assignments created.' });
});

// POST /admin/reset
app.post('/admin/reset', authenticateToken, requireAdmin, (req, res) => {
  const tx = db.transaction(() => {
    db.prepare(`DELETE FROM assignments`).run();
    db.prepare(`UPDATE games SET launched = 0, launched_at = NULL WHERE id = 1`).run();
  });
  tx();
  res.json({ message: 'Game reset. You can launch again.' });
});

// GET /my-child
app.get('/my-child', authenticateToken, (req, res) => {
  const game = db.prepare('SELECT launched FROM games WHERE id = 1').get();
  if (!game.launched) {
    return res.status(400).json({ error: 'Game has not launched yet.' });
  }

  const assignment = db.prepare(
    `SELECT receiver_id FROM assignments WHERE giver_id = ?`
  ).get(req.user.userId);

  if (!assignment) {
    return res.status(404).json({ error: 'No assignment found.' });
  }

  const receiver = db.prepare(
    `SELECT real_name FROM users WHERE id = ?`
  ).get(assignment.receiver_id);

  res.json({ childName: receiver.real_name });
});

// GET /admin/users
app.get('/admin/users', authenticateToken, requireAdmin, (req, res) => {
  const users = db.prepare(
    'SELECT id, username, real_name, is_admin FROM users ORDER BY id'
  ).all();
  res.json({ users });
});

// POST /admin/users/:id/delete
app.post('/admin/users/:id/delete', authenticateToken, requireAdmin, (req, res) => {
  const game = db.prepare('SELECT launched FROM games WHERE id = 1').get();
  if (game.launched) {
    return res.status(400).json({ error: 'Cannot delete users after launch.' });
  }

  const id = parseInt(req.params.id, 10);
  if (id === req.user.userId) {
    return res.status(400).json({ error: 'Cannot delete yourself.' });
  }

  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'User not found.' });
  }

  res.json({ message: 'User deleted.' });
});

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

app.listen(PORT, () => {
  console.log(`Secret Santa server running on http://localhost:${PORT}`);
});
