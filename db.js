
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./data.db', sqlite3.OPEN_READWRITE, (err) => {
  if (err) return console.log(err.message);
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER UNIQUE PRIMARY KEY,
      userId INTEGER UNIQUE,
      username TEXT,
      balance REAL DEFAULT 0,
      tarif REAL DEFAULT 0,
      depositTime INTEGER DEFAULT 0,
      invitedBy INTEGER,
      referrals TEXT DEFAULT '',
      referralUsers TEXT DEFAULT '',
      referralBonus REAL DEFAULT 0
    )
  `);
});

// db.run(`ALTER TABLE users ADD COLUMN referralUsers TEXT DEFAULT ''`, (err) => {
//   if (err) {
//     console.error("Eroare la adăugarea coloanei referralUsers:", err.message);
//   } else {
//     console.log("Coloana referralUsers a fost adăugată cu succes.");
//   }
// });

// db.serialize(() => {
//   db.run("DELETE FROM users", function (err) {
//     if (err) {
//       console.error("Eroare la ștergerea utilizatorilor:", err.message);
//     } else {
//       console.log(`S-au șters ${this.changes} utilizatori.`);
//     }
//   });
// });


module.exports = db;