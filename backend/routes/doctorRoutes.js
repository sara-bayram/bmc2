const express = require('express');
const doctor = require('../controllers/doctorController');
const { authenticate, requireDoctor } = require('../middleware/auth');
const { ensureApprovedDoctor } = require('../middleware/doctorApproved');
const { uploadProfile, uploadResearch } = require('../middleware/upload');

const router = express.Router();

router.use(authenticate, requireDoctor, ensureApprovedDoctor);

router.get('/profile', doctor.getProfile);
router.put('/profile', doctor.updateProfile);
router.post('/profile/image', uploadProfile.single('image'), doctor.uploadProfileImage);

router.get('/schedules', doctor.listSchedules);
router.post('/schedules', doctor.createSchedule);
router.post('/schedules/preview', doctor.previewScheduleGeneration);
router.post('/schedules/generate', doctor.generateSchedulesFromRules);
router.put('/schedules/:id', doctor.updateSchedule);
router.delete('/schedules/:id', doctor.deleteSchedule);

router.get('/appointments', doctor.listAppointments);
router.get('/calendar', doctor.calendarData);
router.patch('/appointments/:id/status', doctor.updateAppointmentStatus);

router.get('/patients/visited', doctor.listVisitedPatients);
router.get('/patients/:patientId/history', doctor.patientHistory);

router.post('/reports', doctor.createMedicalReport);
router.get('/reports', doctor.listMyReports);

router.post('/prescriptions', doctor.createPrescription);

router.get('/research', doctor.listResearch);
router.post('/research', uploadResearch.single('attachment'), doctor.createResearch);
router.put('/research/:id', uploadResearch.single('attachment'), doctor.updateResearch);
router.delete('/research/:id', doctor.deleteResearch);

module.exports = router;
