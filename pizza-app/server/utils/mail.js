const nodemailer = require('nodemailer');
let transporter;
exports.sendMail = async (to, subject, html) => {
  if (!process.env.SMTP_USER) {
    console.log(`\n[MAIL not configured] To: ${to}\nSubject: ${subject}\n${html}\n`);
    return;
  }
  transporter ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587, secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html });
};
