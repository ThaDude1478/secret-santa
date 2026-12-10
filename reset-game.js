const Database = require('better-sqlite3');
const db = new Database('./db.sqlite');

db.prepare(`DELETE FROM assignments`).run();
db.prepare(`UPDATE games SET launched = 0, launched_at = NULL WHERE id = 1`).run();

console.log('Game reset complete. Assignments cleared and launch flag set to false.');
db.close();