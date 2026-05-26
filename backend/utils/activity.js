const ActivityLog = require('../models/ActivityLog');

async function logActivity(action, { actorRole = '', actorId = null, meta = {} } = {}) {
  try {
    await ActivityLog.create({
      action,
      actor_role: actorRole,
      actor_id: actorId,
      meta,
    });
  } catch (e) {
    console.error('Activity log failed', e.message);
  }
}

module.exports = { logActivity };
