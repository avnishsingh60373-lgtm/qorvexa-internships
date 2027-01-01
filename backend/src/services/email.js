const nodemailer = require('nodemailer');
const env = require('../config/env');
const EmailLog = require('../models/EmailLog');

let transporter = null;
let isConfiguredSmtp = false;

function getTransporter() {
  if (transporter) return transporter;

  const host = String(env.smtp.host || '').trim();
  const user = String(env.smtp.user || '').trim();
  const rawPass = String(env.smtp.pass || '').trim();
  const pass = host.toLowerCase() === 'smtp.gmail.com' ? rawPass.replace(/\s+/g, '') : rawPass;

  if (host && user && pass) {
    isConfiguredSmtp = true;
    transporter = nodemailer.createTransport({
      host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user,
        pass,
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

function maskRecipient(email) {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return '[redacted]';
  return `${local.slice(0, 1)}***@${domain}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderEmailTemplate({
  variant = 'student',
  badge = '',
  title,
  greeting = '',
  intro = '',
  otpCode = '',
  metaRows = [],
  note = '',
  ctaLabel = '',
  ctaUrl = '',
  footerText = 'Qorvexa Internships • Project-Based Virtual Internships',
}) {
  const isAdmin = variant === 'admin';
  const accentGrad = isAdmin
    ? 'linear-gradient(90deg,#38bdf8,#0284c7,#1d4ed8)'
    : 'linear-gradient(90deg,#ff6b4a,#f05a40,#e11d48)';
  const btnBg = isAdmin ? '#0284c7' : '#f05a40';
  const badgeColor = isAdmin ? '#0284c7' : '#f05a40';
  const badgeBg = isAdmin ? '#e0f2fe' : '#fff1f0';
  const logoChar = isAdmin ? 'A' : 'Q';
  const brandLabel = isAdmin ? 'Qorvexa Admin' : 'Qorvexa';

  const safeMeta = (metaRows || [])
    .filter((r) => r && r.label && r.value !== undefined && r.value !== '')
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 12px;font-size:12px;color:#64748b;font-weight:600;border-bottom:1px solid #eef2f7;width:38%;">${escapeHtml(r.label)}</td>
        <td style="padding:8px 12px;font-size:13px;color:#0f172a;font-weight:700;border-bottom:1px solid #eef2f7;">${escapeHtml(r.value)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(10,21,38,0.08);border:1px solid #e2e8f0;">
          <tr><td style="height:5px;background:${accentGrad};font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td style="background:#0a1526;padding:18px 26px;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="width:34px;height:34px;border-radius:10px;background:${btnBg};color:#ffffff;font-weight:900;font-size:16px;text-align:center;vertical-align:middle;">${logoChar}</td>
                  <td style="padding-left:10px;color:#ffffff;font-size:17px;font-weight:800;letter-spacing:-0.2px;vertical-align:middle;">${brandLabel}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 26px 22px 26px;color:#0f172a;">
              ${
                badge
                  ? `<div style="display:inline-block;padding:4px 10px;border-radius:999px;background:${badgeBg};color:${badgeColor};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:10px;">${escapeHtml(badge)}</div>`
                  : ''
              }
              <h1 style="margin:0 0 12px 0;font-size:21px;line-height:1.25;color:#0a1526;font-weight:800;">${escapeHtml(title)}</h1>
              ${greeting ? `<p style="margin:0 0 8px 0;font-size:14px;color:#334155;">${escapeHtml(greeting)}</p>` : ''}
              ${intro ? `<p style="margin:0 0 16px 0;font-size:14px;line-height:1.55;color:#475569;">${intro}</p>` : ''}
              ${
                otpCode
                  ? `<div style="margin:18px 0;padding:18px;border-radius:14px;background:#f8fafc;border:1.5px dashed ${badgeColor};text-align:center;">
                      <div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;margin-bottom:6px;">One-Time Code</div>
                      <div style="font-size:32px;font-weight:900;letter-spacing:10px;color:#0a1526;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;padding-left:10px;">${escapeHtml(otpCode)}</div>
                    </div>`
                  : ''
              }
              ${
                safeMeta
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0 18px 0;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;background:#f8fafc;">${safeMeta}</table>`
                  : ''
              }
              ${
                ctaLabel && ctaUrl
                  ? `<div style="margin:20px 0 12px 0;text-align:center;">
                      <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:${btnBg};color:#ffffff;text-decoration:none;font-weight:800;font-size:14px;padding:12px 24px;border-radius:999px;">${escapeHtml(ctaLabel)}</a>
                    </div>`
                  : ''
              }
              ${note ? `<p style="margin:14px 0 0 0;font-size:12px;line-height:1.5;color:#64748b;">${note}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:14px 26px;background:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;font-size:11px;color:#94a3b8;">
              ${escapeHtml(footerText)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function redactSubject(subject) {
  return String(subject || '')
    .replace(/\b\d{6}\b/g, '••••••')
    .slice(0, 180);
}

async function recordEmailLog({ to, subject, variant, status, smtpConfigured, messageId, errorCode, errorMessage, hasAttachment }) {
  try {
    await EmailLog.create({
      toMasked: maskRecipient(to),
      subjectSafe: redactSubject(subject),
      variant: variant === 'admin' || variant === 'system' ? variant : 'student',
      status,
      smtpConfigured: Boolean(smtpConfigured),
      messageId: String(messageId || ''),
      errorCode: String(errorCode || ''),
      errorMessage: String(errorMessage || '').slice(0, 300),
      hasAttachment: Boolean(hasAttachment),
    });
  } catch {
    // Logging must never break email delivery
  }
}

async function sendEmail({ to, subject, html, text, attachments = [], variant }) {
  const tx = getTransporter();
  const inferredVariant =
    variant || (/admin/i.test(String(subject || '')) ? 'admin' : 'student');
  try {
    const info = await tx.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      html,
      attachments,
    });

    if (!isConfiguredSmtp) {
      console.log(`[Email - SMTP not configured in .env] To: ${maskRecipient(to)} | Subject: ${redactSubject(subject)}`);
    }
    await recordEmailLog({
      to,
      subject,
      variant: inferredVariant,
      status: isConfiguredSmtp ? 'sent' : 'dev',
      smtpConfigured: isConfiguredSmtp,
      messageId: info.messageId,
      hasAttachment: Array.isArray(attachments) && attachments.length > 0,
    });
    return { sent: true, smtpConfigured: isConfiguredSmtp, messageId: info.messageId };
  } catch (err) {
    console.error(
      `[Email Error] To: ${maskRecipient(to)} | Subject: ${redactSubject(subject)} | Code: ${err.responseCode || err.code || 'ERR'} | Error: ${err.message}`
    );
    await recordEmailLog({
      to,
      subject,
      variant: inferredVariant,
      status: 'failed',
      smtpConfigured: isConfiguredSmtp,
      errorCode: err.responseCode || err.code || 'ERR',
      errorMessage: err.message,
      hasAttachment: Array.isArray(attachments) && attachments.length > 0,
    });
    return { sent: false, smtpConfigured: isConfiguredSmtp, code: err.responseCode || err.code, error: err.message };
  }
}

module.exports = { sendEmail, escapeHtml, maskRecipient, renderEmailTemplate };
