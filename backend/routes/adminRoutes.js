const express = require('express');
const {
  listPendingDoctors,
  approveDoctor,
  rejectDoctor,
  updateDoctorFeatured,
  createDoctorByAdmin,
  updateDoctorByAdmin,
  deleteDoctorByAdmin,
  createPatientByAdmin,
  updatePatientByAdmin,
  deletePatientByAdmin,
  listUsers,
  setUserActive,
  dashboardStats,
  activityOverview,
  calendarData,
  backupDatabase,
  restoreDatabase,
} = require('../controllers/adminController');
const { getAdminSiteContent, putAdminSiteContent, postHeroImage } = require('../controllers/siteContentController');
const { uploadSiteHero } = require('../middleware/upload');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/site-content', getAdminSiteContent);
router.put('/site-content', putAdminSiteContent);
router.post('/site-content/hero-image/:slideIndex', (req, res, next) => {
  uploadSiteHero.single('hero')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message || 'Upload failed' });
    next();
  });
}, postHeroImage);

router.get('/doctors/pending', listPendingDoctors);
router.post('/doctors', createDoctorByAdmin);
router.patch('/doctors/:id/approve', approveDoctor);
router.patch('/doctors/:id/reject', rejectDoctor);
router.patch('/doctors/:id/featured', updateDoctorFeatured);
router.patch('/doctors/:id', updateDoctorByAdmin);
router.delete('/doctors/:id', deleteDoctorByAdmin);
router.post('/patients', createPatientByAdmin);
router.patch('/patients/:id', updatePatientByAdmin);
router.delete('/patients/:id', deletePatientByAdmin);
router.get('/users', listUsers);
router.patch('/users/:type/:id/active', setUserActive);
router.get('/stats', dashboardStats);
router.get('/activity', activityOverview);
router.get('/calendar', calendarData);
router.post('/backup', backupDatabase);
router.post('/restore', restoreDatabase);

module.exports = router;
