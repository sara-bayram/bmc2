const path = require('path');
const fs = require('fs');

const SITE_SUBDIR = 'site';
const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');

/**
 * Public URL path served by express.static for a file stored under uploads/site/.
 */
function publicUrlForSiteHeroFile(filename) {
  const base = path.basename(String(filename || ''));
  if (!base || base.includes('..')) return null;
  return `/uploads/${SITE_SUBDIR}/${base}`;
}

/**
 * Resolve absolute filesystem path for a hero image we previously stored.
 */
function absolutePathFromPublicSiteUrl(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const prefix = `/uploads/${SITE_SUBDIR}/`;
  if (!publicUrl.startsWith(prefix)) return null;
  const fname = path.basename(publicUrl);
  // hero_slide_<index>_<timestamp>.ext or legacy hero_<timestamp>.ext
  if (!/^hero_(?:slide_\d+_\d+|\d+)\.(jpe?g|png|webp|gif)$/i.test(fname)) return null;
  const dir = path.join(UPLOADS_ROOT, SITE_SUBDIR);
  const fp = path.join(dir, fname);
  if (!fp.startsWith(dir)) return null;
  return fp;
}

/** Remove a previously uploaded hero file from disk (no-op for external URLs). */
function unlinkPriorSiteHeroIfLocal(publicUrl) {
  const fp = absolutePathFromPublicSiteUrl(publicUrl);
  if (fp && fs.existsSync(fp)) {
    try {
      fs.unlinkSync(fp);
    } catch (_) {
      /* ignore */
    }
  }
}

module.exports = {
  publicUrlForSiteHeroFile,
  unlinkPriorSiteHeroIfLocal,
  SITE_SUBDIR,
};
