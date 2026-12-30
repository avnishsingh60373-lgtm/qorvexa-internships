const crypto = require('crypto');
const env = require('../config/env');

const PREFIX = 'enc:v1:';
const ALGO = 'aes-256-gcm';

function getKey() {
  const secret = String(process.env.DATA_ENCRYPTION_KEY || env.dataEncryptionKey || env.jwtStudentSecret || '').trim();
  if (!secret) {
    throw new Error('DATA_ENCRYPTION_KEY or JWT_STUDENT_SECRET is required for field encryption.');
  }
  return crypto.createHash('sha256').update(secret).digest();
}

function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

function encryptField(value) {
  if (value === undefined || value === null || value === '') return value;
  const str = String(value);
  if (isEncrypted(str)) return str;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptField(value) {
  if (value === undefined || value === null || value === '') return value;
  const str = String(value);
  if (!isEncrypted(str)) return str; // legacy plaintext fallback
  try {
    const parts = str.slice(PREFIX.length).split(':');
    if (parts.length !== 3) return '';
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const data = Buffer.from(dataB64, 'base64');
    const decipher = crypto.createDecipheriv(ALGO, getKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

module.exports = { encryptField, decryptField, isEncrypted };
