/**
 * Removes BMC seed users and all related records (schedules, appointments,
 * reports, prescriptions, research posts). Does not remove the admin account.
 * Run: npm run clear-seed (from backend/)
 *
 * Email list must stay in sync with scripts/seed.js (EMAILS).
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const DoctorSchedule = require('../models/DoctorSchedule');
const Appointment = require('../models/Appointment');
const MedicalReport = require('../models/MedicalReport');
const Prescription = require('../models/Prescription');
const ResearchPost = require('../models/ResearchPost');

/** Keep aligned with seed.js EMAILS values (lowercase). */
const SEED_EMAILS = [
  'seed_doctor@bmc.test',
  'seed_doctor2@bmc.test',
  'seed_pending@bmc.test',
  'reject_me@bmc.test',
  'seed_patient@bmc.test',
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI missing in .env');
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected for clear-seed.');

  const doctors = await Doctor.find({ email: { $in: SEED_EMAILS } }).select('_id email');
  const patients = await Patient.find({ email: { $in: SEED_EMAILS } }).select('_id email');
  const doctorIds = doctors.map((d) => d._id);
  const patientIds = patients.map((p) => p._id);

  if (doctorIds.length === 0 && patientIds.length === 0) {
    console.log('No seed doctors or patients found — nothing to remove.');
    await mongoose.disconnect();
    process.exit(0);
  }

  const apts = await Appointment.find({
    $or: [{ doctor_id: { $in: doctorIds } }, { patient_id: { $in: patientIds } }],
  });
  const aptIds = apts.map((a) => a._id);

  const reports = await MedicalReport.find({
    $or: [
      { appointment_id: { $in: aptIds } },
      { doctor_id: { $in: doctorIds } },
      { patient_id: { $in: patientIds } },
    ],
  });
  const reportIds = reports.map((r) => r._id);

  const prescriptions = await Prescription.find({ report_id: { $in: reportIds } });
  for (const rx of prescriptions) {
    if (rx.pdf_file && rx.pdf_file.startsWith('/uploads/')) {
      const abs = path.join(__dirname, '..', rx.pdf_file.replace(/^\//, ''));
      try {
        if (fs.existsSync(abs)) fs.unlinkSync(abs);
      } catch (e) {
        console.warn('Could not remove PDF file:', abs, e.message);
      }
    }
  }

  const prDel = await Prescription.deleteMany({ report_id: { $in: reportIds } });
  const reportDel = await MedicalReport.deleteMany({ _id: { $in: reportIds } });
  const aptDel = await Appointment.deleteMany({ _id: { $in: aptIds } });
  const schedDel = await DoctorSchedule.deleteMany({ doctor_id: { $in: doctorIds } });
  const postDel = await ResearchPost.deleteMany({ doctor_id: { $in: doctorIds } });
  const docDel = await Doctor.deleteMany({ _id: { $in: doctorIds } });
  const patDel = await Patient.deleteMany({ _id: { $in: patientIds } });

  console.log('Clear-seed summary:', {
    doctors_removed: docDel.deletedCount,
    patients_removed: patDel.deletedCount,
    appointments_removed: aptDel.deletedCount,
    reports_removed: reportDel.deletedCount,
    prescriptions_removed: prDel.deletedCount,
    schedules_removed: schedDel.deletedCount,
    research_posts_removed: postDel.deletedCount,
  });

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
