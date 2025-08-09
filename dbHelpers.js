
const db = require('./db');

function getUser(userId, username) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE userId = ?', [userId], (err, row) => {
      if (err) return reject(err);
      if (row) {
        resolve(row);
      } else {
        db.run(
          'INSERT INTO users (userId, username) VALUES (?, ?)',
          [userId, username],
          function (err) {
            if (err) return reject(err);
            resolve({
              userId,
              username,
              balance: 0,
              tarif: 0,
              depositTime: 0,
              invitedBy: null,
              referrals: '',
              referralBonus: 0,
            });
          }
        );
      }
    });
  });
}

function updateBalance(userId, amount) {
  return new Promise((resolve, reject) => {
    db.run('UPDATE users SET balance = balance + ? WHERE userId = ?', [amount, userId], function (err) {
      if (err) return reject(err);
      resolve();
    });
  });
}

function setReferral(userId, invitedBy) {
  return new Promise((resolve, reject) => {
    db.run('UPDATE users SET invitedBy = ? WHERE userId = ?', [invitedBy, userId], function (err) {
      if (err) return reject(err);
      resolve();
    });
  });
}

function addReferral(inviterId, referralId) {
  db.get('SELECT referrals FROM users WHERE userId = ?', [inviterId], (err, row) => {
    if (err) return;
    let referrals = row?.referrals?.split(',').filter(Boolean) || [];
    if (!referrals.includes(referralId.toString())) {
      referrals.push(referralId.toString());
      db.run('UPDATE users SET referrals = ? WHERE userId = ?', [referrals.join(','), inviterId]);
    }
  });
}

function setTarif(userId, tarif) {
  return new Promise((resolve, reject) => {
    db.run('UPDATE users SET tarif = ?, depositTime = ? WHERE userId = ?', [tarif, Date.now(), userId], function (err) {
      if (err) return reject(err);
      resolve();
    });
  });
}

module.exports = {
  getUser,
  updateBalance,
  setReferral,
  addReferral,
  setTarif,
};
