function hasNonEmptyTrimmed(s) {
  return typeof s === 'string' && s.trim().length > 0;
}

/** Name, specialization, and profile image — required to appear on the homepage. */
function eligibilityForHomepage(doc) {
  if (!hasNonEmptyTrimmed(doc.first_name) || !hasNonEmptyTrimmed(doc.last_name)) {
    return 'Name is required';
  }
  if (!hasNonEmptyTrimmed(doc.specialization)) {
    return 'Specialization is required before featuring this doctor';
  }
  if (!hasNonEmptyTrimmed(doc.profile_image)) {
    return 'Profile image is required before featuring this doctor';
  }
  return null;
}

/** Admin may set is_featured only when these pass. */
function canSetFeaturedFlag(doc) {
  if (doc.approval_status !== 'approved') {
    return 'Only approved doctors can be featured';
  }
  if (doc.is_active === false) {
    return 'Inactive doctors cannot be featured';
  }
  return eligibilityForHomepage(doc);
}

module.exports = { eligibilityForHomepage, canSetFeaturedFlag, hasNonEmptyTrimmed };
