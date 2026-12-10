const Database = require('better-sqlite3');
const db = new Database('./db.sqlite');

db.prepare(`DELETE FROM assignments`).run();
db.prepare(`DELETE FROM users`).run();
db.prepare(`UPDATE games SET launched = 0, launched_at = NULL WHERE id = 1`).run();

console.log('Full reset complete. All users and assignments deleted.');
db.close();