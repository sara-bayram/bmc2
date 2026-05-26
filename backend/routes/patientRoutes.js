const express = require('express');
const patient = require('../controllers/patientController');
const { authenticate, requirePatient } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requirePatient);

router.get('/specialties', patient.listDoctorSpecialties);
router.get('/doctors', patient.browseDoctors);
router.get('/doctors/:id/availability', patient.doctorAvailability);
router.get('/doctors/:id', patient.doctorProfile);
router.put('/profile', patient.updatePatientProfile);

router.post('/appointments', patient.bookAppointment);
router.get('/appointments', patient.listAppointments);

router.get('/reports', patient.listReports);
router.get('/reports/:id/pdf', patient.getReportPdf);

router.get('/prescriptions', patient.listPrescriptions);
router.get('/prescriptions/:id/pdf', patient.downloadPrescription);

module.exports = router;
