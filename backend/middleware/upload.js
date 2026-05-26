const path = require('path');
const fs = require('fs');
const multer = require('multer');

const root = path.join(__dirname, '..', 'uploads');

function ensure(sub) {
  const dir = path.join(root, sub);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const profileStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, ensure('profiles')),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `profile_${Date.now()}${ext}`);
  },
});

const researchStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, ensure('research')),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    cb(null, `research_${Date.now()}${ext}`);
  },
});

const ALLOWED_SITE_IMAGE = /^image\/(jpeg|png|webp|gif)$/i;

const siteHeroStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, ensure('site')),
  filename: (req, file, cb) => {
    const slideIndex = Math.min(3, Math.max(0, parseInt(String(req.params?.slideIndex ?? '0'), 10) || 0));
    const ext = path.extname(file.originalname) || '.jpg';
    const safe = /\.(jpe?g|png|webp|gif)$/i.test(ext) ? ext.toLowerCase() : '.jpg';
    cb(null, `hero_slide_${slideIndex}_${Date.now()}${safe}`);
  },
});

const uploadProfile = multer({
  storage: profileStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadResearch = multer({
  storage: researchStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
});

const uploadSiteHero = multer({
  storage: siteHeroStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_SITE_IMAGE.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, WebP, or GIF images are allowed for the hero'));
  },
});

module.exports = { uploadProfile, uploadResearch, uploadSiteHero };
