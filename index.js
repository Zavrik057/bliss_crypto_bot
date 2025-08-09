

require('dotenv').config()
const { Bot, GrammyError, HttpError, InlineKeyboard, Keyboard } = require('grammy');
const { REFERRALS, IMAGE_PREVIEW } = require('./config');
const db = require('./db');
const { hydrate } = require("@grammyjs/hydrate")
const shedule = require('node-schedule');
const { customAlphabet } = require('nanoid');




const bot = new Bot(process.env.BOT_API);
bot.use(hydrate());

const KEYBOARD = new InlineKeyboard()
   .text('💎Реферальная система', 'partners');

// const KEYBOARD = new InlineKeyboard()
// .text('🏧Deposit', 'disabled')
// .text('💎partners', 'partners')
// .row()
// .text('⭐️premium', 'disabled')
// .text('📙information', 'disabled')
// .row()
// .text('🧑‍💼support', 'disabled')
// .text('💭community', 'disabled');

let readyToGetSumm = false;
const nanoidNumbers = customAlphabet('0123456789', 6);

bot.api.setMyCommands([
   {
      command: 'start',
      description: 'lanseaza botul',
   },
])

bot.command('start', async (ctx) => {

   await ctx.replyWithPhoto(
      IMAGE_PREVIEW,
      {
         caption: " " + "\n *👋 Добро пожаловать в Bliss!*\n" + "\nСпасибо, что присоединились к нам..\nOсновной запуск - 11.08.2025, в 11:00 по мск ⏰\n\nMожете использовать реферальную систему, чтобы приглашать новых друзей получить бонусы.👇",
         parse_mode: "Markdown",
         reply_markup: KEYBOARD,
      }
   );

   const userId = ctx.from.id;
   const username = ctx.from.username;
   const args = ctx.message.text.split(" ");
   let invitedBy = args[1] ? parseInt(args[1]) : null;
   console.log('invitedBy', invitedBy);

   if (invitedBy === userId) invitedBy = null;

   db.get(`SELECT * FROM users WHERE userId = ?`, [userId], (err, row) => {
      if (err) return console.error(err);

      if (!row) {

         db.run(`
          INSERT INTO users (id, userId, username, balance, tarif, depositTime, invitedBy, referrals, referralUsers)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [nanoidNumbers(), userId, username, 0, 0, 0, invitedBy, '', ''], (err) => {
            if (err) return console.error(err);

            if (invitedBy) {

               db.get(`SELECT * FROM users WHERE userId = ?`, [invitedBy], (err, inviter) => {
                  if (err) return console.error(err);
                  if (!inviter) return;

                  let referrals = inviter?.referrals || '';
                  let refUsers = inviter?.referralUsers || ''

                  if (!referrals.split('|').includes(userId)) {

                     ctx.api.sendMessage(invitedBy, `Пользователь ${username || ctx.from.first_name} посетил вашу ссылку 🤝`);

                     if (referrals == '') {
                        referrals = `${userId}`;
                     } else {
                        referrals = `${referrals}|${userId}`;
                     }

                     if (refUsers == '') {
                        refUsers = `${username || ctx.from.first_name}`;
                     } else {
                        refUsers = `${refUsers}|${username || ctx.from.first_name}`;
                     }
                     db.run(`UPDATE users SET referrals = ? WHERE userId = ?`,
                        [referrals, invitedBy], (err) => {
                           if (err) {
                              console.error(err)
                           } else {
                              const extraTarif = REFERRALS.slice(0, referrals.split('|').length).reduce((val, item) => item + val, 0);
                              console.log('extra', extraTarif);
                              db.run(`UPDATE users SET tarif = tarif + ? WHERE userId = ?`,
                                 [extraTarif, userId]
                              );
                           }
                        });
                     db.run('UPDATE users SET referralUsers = ? WHERE userId = ?', [refUsers, invitedBy])
                  }
               });
            }
         });
      }
   });
});
// const depositKeyboard = new InlineKeyboard()
//    .text('+dep', 'dep')
//    .row()
//    .text('back', 'delete');

// const depKeyboard = new InlineKeyboard()
//    .text('USDT - TRC20', 'value_1')
//    .row()
//    .text('USDT - BEP20', 'value_2')
//    .row()
//    .text('🚫close', 'delete_dep');

// bot.callbackQuery('deposit', async (ctx) => {

//    await ctx.reply('💰вход: 10-49,99$ - депозит работает 24 часа - 1,5%\n  💰вход: 50-99,99$ - депозит работает 168 часов - 1,7%\n💰вход: 100-499,99$ - депозит работает 336 часов - 2%\n  💰вход: 500-999,99$ - депозит работает 504 часов - 2,5\n💰вход: 1000-4999,99$ - депозит работает 672 часа - 3%\n', {
//       reply_markup: depositKeyboard
//    })
// });

bot.callbackQuery('partners', async (ctx) => {

   const userId = ctx.from.id;
   const botUsername = ctx.me.username;
   const referralLink = `https://t.me/${botUsername}?start=${userId}`;

   db.get(`SELECT referrals FROM users WHERE userId = ?`, [userId], async (err, row) => {

      const referMenu = new InlineKeyboard()
         .text('Партёры', 'partners_list')
         .text('Назад', 'delete');

      let numberOfPartners;
      if (row?.referrals === '') {
         numberOfPartners = 0;
      } else {
         numberOfPartners = row?.referrals.split('|').length;
      }
      await ctx.reply(
         'Партнёрская программа\n\n' +
         '1-й уровень 9%\n' +
         '2-й уровень 8%\n' +
         '3-й уровень 7%\n' +
         '4-й уровень 6%\n' +
         '5-й уровень 5%\n\n' +
         `👥Партнёров: ${numberOfPartners} \n\n` +
         'Реферальная ссылка 👇:\n' +
         `${referralLink}`,
         {
            reply_markup: referMenu
         }
      );
   });
})

bot.callbackQuery('partners_list', async (ctx) => {

   const partnersListKeyboard = new InlineKeyboard()
      .text('Назад', 'delete');

   const userId = ctx.from.id;
   db.get('SELECT referralUsers FROM users WHERE userId = ?', [userId], async (err, refUsers) => {
      if (refUsers.referralUsers !== '') {
         const list = refUsers.referralUsers?.split('|');

         await ctx.callbackQuery.message.editText(
            'Реферальный список \n\n' +
            `${list.map(item => {
               return item + '\n'
            })
            }`, { reply_markup: partnersListKeyboard });
      } else {
         await ctx.callbackQuery.message.editText('У вас нет рефералов', { reply_markup: partnersListKeyboard });
      }
   })
})

// bot.callbackQuery('disabled', async (ctx) => {
//    await ctx.reply('Этот раздел пока не доступен');
// })
// bot.callbackQuery('dep', async (ctx) => {

//    await ctx.callbackQuery.message.editText(
//       '➕Пополнить' +
//       'Вы собираетесь пополнить ваш Депозитный счёт' +
//       'Выберете способ пополнения'
//       ,
//       {
//          reply_markup: depKeyboard,
//       }
//    )
// })

// bot.callbackQuery(['value_1', 'value_2'], async (ctx) => {

//    readyToGetSumm = true;

//    await ctx.callbackQuery.message.editText(
//       '➕Пополнить' +
//       'Вы собираетесь пополнить ваш Депозитный счёт' +
//       'Выберете способ пополнения' +
//       '\n\nВоспользуйтесь  клавиатурой и введите сумму 👇Минимальная сумма пополнения: 10'
//       ,
//       {
//          reply_markup: depKeyboard,
//       }
//    )
// })

// bot.callbackQuery('delete_dep', async (ctx) => {

//    readyToGetSumm = false;
//    await ctx.callbackQuery.message.editText('💰вход: 10-49,99$ - депозит работает 24 часа - 1,5%\n  💰вход: 50-99,99$ - депозит работает 168 часов - 1,7%\n💰вход: 100-499,99$ - депозит работает 336 часов - 2%\n  💰вход: 500-999,99$ - депозит работает 504 часов - 2,5\n💰вход: 1000-4999,99$ - депозит работает 672 часа - 3%\n', {
//       reply_markup: depositKeyboard
//    })
// })

bot.callbackQuery("delete", async (ctx) => {
   await ctx.answerCallbackQuery();
   await ctx.deleteMessage();
});

// bot.callbackQuery("depo", async (ctx) => {
//    const userId = ctx.from.id;

//    if (!users[userId]) {
//       await ctx.reply("Mai întâi apasă /start");
//       return;
//    }

//    const depositAmount = 100;
//    users[userId].balance += depositAmount;

//    await ctx.reply(`✅ Ai depus ${depositAmount} USDT.`);

//    const invitedUser = users[userId].invitedBy;
//    if (invitedUser && users[invitedUser]) {
//       const bonus = depositAmount * 0.1;
//       users[invitedUser].balance += bonus;

//       await ctx.api.sendMessage(invitedUser, `🎁 Ai primit un bonus de ${bonus} USDT pentru că ai invitat pe ${ctx.from.first_name}`);
//    }
// });

// bot.command("balance", async (ctx) => {
//    const userId = ctx.from.id;
//    db.get(`SELECT balance FROM users WHERE userId = ?`, [userId], (err, row) => {
//       if (err) {
//          console.error(err);
//          return ctx.reply("⚠️ Eroare la citirea din baza de date.");
//       }
//       if (!row) {
//          return ctx.reply("Nu ești înregistrat. Folosește /start.");
//       }

//       ctx.reply(`💰 Soldul tău este: ${row.balance} USDT`);
//    });
// });

// bot.hears('show', async (ctx) => {
//    ctx.reply(JSON.stringify(users));
// });

// bot.command("refer", async (ctx) => {
//    const userId = ctx.from.id;
//    const botUsername = ctx.me.username;
//    const referralLink = `https://t.me/${botUsername}?start=${userId}`;
//    const referMenu = new InlineKeyboard()
//       .text('back', 'delete');

//    db.get(`SELECT referrals FROM users WHERE userId = ?`, [userId], (err, row) => {
//       if (err) {
//          console.error(err);
//          return ctx.reply("⚠️ Eroare la citirea din baza de date.");
//       }
//       if (!row) {
//          return ctx.reply("Nu ești înregistrat. Folosește /start.");
//       }

//       return ctx.reply(`you invited ${row.referrals.split('|').length} friends`);
//    });

//    await ctx.reply(
//       `🔗 Invite your friends using this link:\n${referralLink}\n\n` +
//       `When someone joins using your link and makes a deposit, you'll get a bonus!`,
//       {
//          reply_markup: referMenu
//       }
//    );
// });

bot.command('enum', async (ctx) => {
   let sql = 'SELECT * FROM users';
   db.all(sql, [], (err, rows) => {
      rows.forEach(item => {
         console.log(item);
      })
   })
})

// bot.hears('id', async (ctx) => {
//    await ctx.reply(`your id : ${ctx.from.id}`);
// });

// bot.command('cash', async (ctx) => {
//    await ctx.reply(`your cash : ${currentBalance}`);
// });

// bot.on(':text', async (ctx) => {
//    const userId = ctx.from.id;
//    const message = parseInt(ctx.message.text);
//    if (readyToGetSumm) {
//       if (isNaN(message)) {
//          await ctx.reply('enter please a number');
//       } else {
//          const { time, discound } = getTarif(message);
//          db.run(
//             `UPDATE users 
//              SET depositTime = ?, tarif = ?, balance = balance + ? 
//              WHERE userId = ?`,
//             [time, discound, message * discound, userId],
//             function (err) {
//                if (err) {
//                   console.error(err);
//                   return ctx.reply('⚠️ Error saving your tarif to database.');
//                }

//                ctx.reply(
//                   `✅ Your tarif is: ${discound}\n💰 Added ${message} to your balance.`
//                );
//             }
//          );

//          const startTime = new Date(Date.now());
//          const endTime = new Date(startTime.getTime() + 1000 * 60 * 60 * time);
//          const balancePerMinute = (message * discound / 100) / (time * 60)

//          const timer = shedule.scheduleJob(TIMER_STAMPS, async () => {
//             db.run('UPDATE users SET balance = balance + ? WHERE userId = ?', [balancePerMinute, userId]);
//          });

//          const endTimer = shedule.scheduleJob(endTime, async () => {
//             timer.cancel();
//             await ctx.reply('timer is stoped');
//          });
//       }
//    }
// })

bot.catch((err) => {
   const ctx = err.ctx;
   console.error(`Error while handling update ${ctx.update.update_id}:`);
   const e = err.errorl;

   if (e instanceof GrammyError) {
      console.error('Error in request:', e.description);
   } else if (e instanceof HttpError) {
      console.error('Could not contact Telegram:', e);
   } else {
      console.error('Unknown error:', e);
   }
});

bot.start();


