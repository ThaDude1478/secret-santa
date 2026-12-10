const Database = require('better-sqlite3');
const db = new Database('./db.sqlite');

const result = db.prepare(`UPDATE users SET is_admin = 1 WHERE username = 'ThaDude1478'`).run();

if (result.changes === 0) {
  console.log('No user found with username ThaDude1478.');
} else {
  console.log('Admin updated successfully for ThaDude1478.');
}

db.close();