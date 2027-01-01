const fs = require('fs');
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

function parseFromAddress(rawFrom) {
  const s = String(rawFrom || '').trim();
  const m = s.match(/^(?:"?([^"]*)"?\s*)?<([^>]+)>$/);
  if (m) {
    return { name: (m[1] || 'Qorvexa Internships').trim(), email: m[2].trim() };
  }
  return { name: 'Qorvexa Internships', email: s || 'no-reply@qorvexa.in' };
}

function serializeAttachments(attachments = []) {
  return (attachments || [])
    .map((att) => {
      if (!att) return null;
      let buf = null;
      if (Buffer.isBuffer(att.content)) buf = att.content;
      else if (typeof att.content === 'string') buf = Buffer.from(att.content, att.encoding || 'utf8');
      else if (att.path && fs.existsSync(att.path)) buf = fs.readFileSync(att.path);
      if (!buf) return null;
      return {
        name: att.filename || 'attachment.pdf',
        content: buf.toString('base64'),
      };
    })
    .filter(Boolean);
}

async function sendViaBrevo({ to, subject, html, text, attachments }) {
  const sender = parseFromAddress(env.emailFrom || env.smtp.from || env.smtp.user);
  const payload = {
    sender: { name: sender.name, email: sender.email },
    to: [{ email: to }],
    subject,
    htmlContent: html,
    textContent: text,
  };
  const encoded = serializeAttachments(attachments);
  if (encoded.length > 0) {
    payload.attachment = encoded.map((a) => ({ name: a.name, content: a.content }));
  }
  const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': env.brevoApiKey,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data.message || `Brevo HTTP ${resp.status}`);
    err.code = `BREVO_${resp.status}`;
    throw err;
  }
  return data.messageId || 'brevo-sent';
}

async function sendViaResend({ to, subject, html, text, attachments }) {
  const sender = parseFromAddress(env.emailFrom || env.smtp.from || env.smtp.user);
  const payload = {
    from: `${sender.name} <${sender.email}>`,
    to: [to],
    subject,
    html,
    text,
  };
  const encoded = serializeAttachments(attachments);
  if (encoded.length > 0) {
    payload.attachments = encoded.map((a) => ({ filename: a.name, content: a.content }));
  }
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.resendApiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data.message || `Resend HTTP ${resp.status}`);
    err.code = `RESEND_${resp.status}`;
    throw err;
  }
  return data.id || 'resend-sent';
}

let gmailAccessTokenCache = { token: '', expiresAt: 0 };

function toBase64Url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function encodeMimeHeader(str) {
  const s = String(str || '');
  if (/^[\x20-\x7E]*$/.test(s)) return s;
  return `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
}

function sanitizeHeaderValue(str) {
  return String(str || '').replace(/[\r\n]+/g, ' ').trim();
}

function buildMimeMessage({ fromHeader, to, subject, text, html, attachments }) {
  const encodedAtts = serializeAttachments(attachments);
  const altBoundary = `qrx_alt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const mixBoundary = `qrx_mix_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const headers = [
    `From: ${sanitizeHeaderValue(fromHeader)}`,
    `To: ${sanitizeHeaderValue(to)}`,
    `Subject: ${encodeMimeHeader(sanitizeHeaderValue(subject))}`,
    'MIME-Version: 1.0',
  ];

  const altPart = [
    `--${altBoundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(String(text || ''), 'utf8').toString('base64'),
    `--${altBoundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(String(html || ''), 'utf8').toString('base64'),
    `--${altBoundary}--`,
  ].join('\r\n');

  if (encodedAtts.length === 0) {
    headers.push(`Content-Type: multipart/alternative; boundary="${altBoundary}"`);
    return `${headers.join('\r\n')}\r\n\r\n${altPart}`;
  }

  headers.push(`Content-Type: multipart/mixed; boundary="${mixBoundary}"`);
  const parts = [
    `--${mixBoundary}`,
    `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
    '',
    altPart,
  ];
  for (const att of encodedAtts) {
    const safeName = sanitizeHeaderValue(att.name).replace(/"/g, '');
    const mimeType = safeName.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : 'application/octet-stream';
    parts.push(
      `--${mixBoundary}`,
      `Content-Type: ${mimeType}; name="${safeName}"`,
      `Content-Disposition: attachment; filename="${safeName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      att.content
    );
  }
  parts.push(`--${mixBoundary}--`);
  return `${headers.join('\r\n')}\r\n\r\n${parts.join('\r\n')}`;
}

async function getGmailAccessToken() {
  if (gmailAccessTokenCache.token && Date.now() < gmailAccessTokenCache.expiresAt) {
    return gmailAccessTokenCache.token;
  }
  const body = new URLSearchParams({
    client_id: env.gmailApi.clientId,
    client_secret: env.gmailApi.clientSecret,
    refresh_token: env.gmailApi.refreshToken,
    grant_type: 'refresh_token',
  });
  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(10000),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.access_token) {
    const err = new Error(data.error_description || data.error || `Gmail OAuth HTTP ${resp.status}`);
    err.code = `GMAIL_OAUTH_${resp.status}`;
    throw err;
  }
  gmailAccessTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + Math.max(60, Number(data.expires_in || 3600) - 120) * 1000,
  };
  return data.access_token;
}

async function sendViaGmailApi({ to, subject, html, text, attachments }) {
  const accessToken = await getGmailAccessToken();
  const sender = parseFromAddress(env.emailFrom || env.smtp.from || env.smtp.user);
  const fromHeader = `${sender.name} <${sender.email}>`;
  const rawMime = buildMimeMessage({ fromHeader, to, subject, text, html, attachments });

  const resp = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ raw: toBase64Url(rawMime) }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data?.error?.message || `Gmail API HTTP ${resp.status}`);
    err.code = `GMAIL_API_${resp.status}`;
    throw err;
  }
  return data.id || 'gmail-api-sent';
}

async function sendEmail({ to, subject, html, text, attachments = [], variant }) {
  const inferredVariant =
    variant || (/admin/i.test(String(subject || '')) ? 'admin' : 'student');
  const plainText = text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const hasAttachment = Array.isArray(attachments) && attachments.length > 0;

  // 1. Prefer HTTPS Email APIs (works on Render free tier where outbound SMTP 465/587 are blocked)
  const hasGmailApi =
    Boolean(env.gmailApi?.clientId) &&
    Boolean(env.gmailApi?.clientSecret) &&
    Boolean(env.gmailApi?.refreshToken);

  if (hasGmailApi || env.brevoApiKey || env.resendApiKey) {
    const provider = hasGmailApi ? 'gmail-api' : env.brevoApiKey ? 'brevo' : 'resend';
    try {
      const messageId =
        provider === 'gmail-api'
          ? await sendViaGmailApi({ to, subject, html, text: plainText, attachments })
          : provider === 'brevo'
          ? await sendViaBrevo({ to, subject, html, text: plainText, attachments })
          : await sendViaResend({ to, subject, html, text: plainText, attachments });
      await recordEmailLog({
        to,
        subject,
        variant: inferredVariant,
        status: 'sent',
        smtpConfigured: true,
        messageId,
        hasAttachment,
      });
      return { sent: true, smtpConfigured: true, provider, messageId };
    } catch (err) {
      console.error(
        `[Email Error:${provider}] To: ${maskRecipient(to)} | Subject: ${redactSubject(subject)} | Code: ${err.code || 'ERR'} | Error: ${err.message}`
      );
      await recordEmailLog({
        to,
        subject,
        variant: inferredVariant,
        status: 'failed',
        smtpConfigured: true,
        errorCode: err.code || 'ERR',
        errorMessage: err.message,
        hasAttachment,
      });
      return { sent: false, smtpConfigured: true, provider, code: err.code, error: err.message };
    }
  }

  // 2. Fallback to Nodemailer SMTP (local dev / paid hosts with open SMTP ports)
  const tx = getTransporter();
  try {
    const info = await tx.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: plainText,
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
      hasAttachment,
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
      hasAttachment,
    });
    return { sent: false, smtpConfigured: isConfiguredSmtp, code: err.responseCode || err.code, error: err.message };
  }
}

module.exports = { sendEmail, escapeHtml, maskRecipient, renderEmailTemplate };
