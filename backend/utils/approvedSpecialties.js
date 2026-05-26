const Doctor = require('../models/Doctor');

/** Distinct non-empty specializations among approved active doctors (trimmed, sorted). */
async function listApprovedDoctorSpecialties() {
  const docs = await Doctor.find({ approval_status: 'approved', is_active: true })
    .select('specialization')
    .lean();
  const seen = new Set();
  const out = [];
  for (const d of docs) {
    const s = (d.specialization || '').trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  out.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  return out;
}

module.exports = { listApprovedDoctorSpecialties };
