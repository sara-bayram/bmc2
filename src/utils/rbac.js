/** Frontend helpers mirroring API roles — use with useAuth() */

export function canAccessAdmin(role) {
  return role === 'admin';
}

export function canAccessDoctorPortal(role, doctorUser) {
  if (role !== 'doctor' || !doctorUser) return false;
  return doctorUser.approval_status === 'approved' && doctorUser.is_active !== false;
}

export function canAccessPatientPortal(role) {
  return role === 'patient';
}
