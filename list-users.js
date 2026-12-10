const Database = require('better-sqlite3');
const db = new Database('./db.sqlite');
const users = db.prepare('SELECT id, username, real_name, is_admin FROM users').all();
console.table(users);
db.close();