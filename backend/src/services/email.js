const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;
let isConfiguredSmtp = false;

function getTransporter() {
  if (transporter) return transporter;

  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    isConfiguredSmtp = true;
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  } else {
    isConfiguredSmtp = false;
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, html, text, attachments = [] }) {
  const tx = getTransporter();
  try {
    const info = await tx.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: text || html.replace(/<[^>]+>/g, ' '),
      html,
      attachments,
    });

    if (!isConfiguredSmtp) {
      console.log(`[Email - SMTP not configured in .env] To: ${to} | Subject: ${subject}`);
    }
    return { sent: true, smtpConfigured: isConfiguredSmtp, messageId: info.messageId };
  } catch (err) {
    console.error(`[Email Error] To: ${to} | Subject: ${subject} | Error: ${err.message}`);
    return { sent: false, smtpConfigured: isConfiguredSmtp, error: err.message };
  }
}

module.exports = { sendEmail };
