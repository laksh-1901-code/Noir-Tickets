const nodemailer = require('nodemailer');

module.exports = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`[mail not sent - no credentials] to=${to} subject="${subject}"`);
    return;
  }
  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  await transport.sendMail({ from: `"NOIR Tickets" <${process.env.EMAIL_USER}>`, to, subject, html });
  console.log('Mail sent to', to);
};
