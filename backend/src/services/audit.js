const AuditLog = require('../models/AuditLog');

async function logAudit({ actorType = 'admin', actorId, action, targetType = '', targetId = '', details = {}, req = null }) {
  try {
    await AuditLog.create({
      actorType,
      actorId: String(actorId || 'system'),
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      details,
      ip: req ? req.ip || req.headers['x-forwarded-for'] || '' : '',
    });
  } catch (err) {
    console.error('[AuditLog Error]', err.message);
  }
}

module.exports = { logAudit };
