const { verifyToken } = require('../utils/jwt');

/**
 * Reads JWT from Authorization: Bearer <token> only.
 * Attaches req.auth = { sub, role } (sub = user id for that role's collection).
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const parts = header.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ message: 'Missing or invalid Authorization header' });
  }
  try {
    const decoded = verifyToken(parts[1]);
    const sub = decoded.sub;
    const role = decoded.role;
    if (!sub || !role) {
      return res.status(401).json({ message: 'Invalid token payload' });
    }
    req.auth = { sub, role };
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/** @param {string[]} roles */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).json({ message: 'Unauthorized' });
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ message: 'Forbidden for this role' });
    }
    next();
  };
}

/** Shorthand helpers for RBAC */
const requireAdmin = requireRole('admin');
const requireDoctor = requireRole('doctor');
const requirePatient = requireRole('patient');

module.exports = {
  authenticate,
  requireRole,
  requireAdmin,
  requireDoctor,
  requirePatient,
};
