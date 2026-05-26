const Doctor = require('../models/Doctor');

async function ensureApprovedDoctor(req, res, next) {
  try {
    const doc = await Doctor.findById(req.auth.sub).select('approval_status is_active');
    if (!doc || !doc.is_active) {
      return res.status(403).json({ message: 'Doctor account inactive' });
    }
    if (doc.approval_status !== 'approved') {
      return res.status(403).json({ message: 'Doctor registration not approved yet' });
    }
    next();
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { ensureApprovedDoctor };
