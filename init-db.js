const Database = require('better-sqlite3');
const path = require('path');

const db = new Database('./db.sqlite');

// Phase 2: Database schema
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

// Seed the games row if missing
db.prepare(`INSERT OR IGNORE INTO games (id, launched) VALUES (1, 0)`).run();

console.log('Database schema initialized successfully.');
db.close();
