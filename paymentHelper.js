
const Coinpayments = require('coinpayments');

const client = new Coinpayments({
  key: "YOUR_PUBLIC_KEY",
  secret: "YOUR_PRIVATE_KEY"
});

module.exports = client;