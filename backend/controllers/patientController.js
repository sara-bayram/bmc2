const Doctor = require('../models/Doctor');
const { listApprovedDoctorSpecialties } = require('../utils/approvedSpecialties');
const DoctorSchedule = require('../models/DoctorSchedule');
const ResearchPost = require('../models/ResearchPost');
const Appointment = require('../models/Appointment');
const MedicalReport = require('../models/MedicalReport');
const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');
const { logActivity } = require('../utils/activity');
const { notifyPatientEmail } = require('../utils/email');
const { buildMedicalReportPdf } = require('../utils/pdfReport');
const path = require('path');
const fs = require('fs');

async function browseDoctors(_req, res) {
  const list = await Doctor.find({ approval_status: 'approved', is_active: true })
    .select('-password')
    .sort({ last_name: 1 });
  res.json(list);
}

async function listDoctorSpecialties(_req, res) {
  const out = await listApprovedDoctorSpecialties();
  res.json(out);
}

async function doctorProfile(req, res) {
  const doc = await Doctor.findOne({
    _id: req.params.id,
    approval_status: 'approved',
    is_active: true,
  }).select('-password');
  if (!doc) return res.status(404).json({ message: 'Doctor not found' });
  const feed = await ResearchPost.find({ doctor_id: doc._id }).sort({ createdAt: -1 });
  res.json({ doctor: doc, research_feed: feed });
}

function normalizeSlotTime(t) {
  if (t == null) return null;
  const m = String(t).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

/** GET /patient/doctors/:id/availability?year=&month= — weekly hours + booked times for calendar booking */
async function doctorAvailability(req, res) {
  const doctor = await Doctor.findOne({
    _id: req.params.id,
    approval_status: 'approved',
    is_active: true,
  }).select('_id');
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = req.query.month != null ? Number(req.query.month) : now.getMonth() + 1;
  if (month < 1 || month > 12) return res.status(400).json({ message: 'month must be 1–12' });
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  const [schedules, appointments] = await Promise.all([
    DoctorSchedule.find({ doctor_id: doctor._id }).sort({ available_day: 1, start_time: 1 }).lean(),
    Appointment.find({
      doctor_id: doctor._id,
      appointment_date: { $gte: start, $lte: end },
      status: { $nin: ['cancelled', 'rejected'] },
    })
      .select('appointment_date appointment_time')
      .lean(),
  ]);
  const booked_slots = {};
  for (const a of appointments) {
    const d = new Date(a.appointment_date);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const norm = normalizeSlotTime(a.appointment_time);
    if (!norm) continue;
    if (!booked_slots[key]) booked_slots[key] = [];
    booked_slots[key].push(norm);
  }
  res.json({ year, month, schedules, booked_slots });
}

async function bookAppointment(req, res) {
  const { doctor_id, appointment_date, appointment_time, reason } = req.body;
  if (!doctor_id || !appointment_date || !appointment_time) {
    return res.status(400).json({ message: 'doctor_id, appointment_date, appointment_time required' });
  }
  const doctor = await Doctor.findOne({
    _id: doctor_id,
    approval_status: 'approved',
    is_active: true,
  });
  if (!doctor) return res.status(404).json({ message: 'Doctor not available' });
  const apt = await Appointment.create({
    patient_id: req.auth.sub,
    doctor_id,
    appointment_date: new Date(appointment_date),
    appointment_time,
    reason: reason || '',
    status: 'pending',
  });
  await logActivity('appointment_booked', { actorRole: 'patient', actorId: req.auth.sub, meta: { id: apt._id } });
  const patient = await Patient.findById(req.auth.sub);
  if (patient?.email) {
    await notifyPatientEmail(patient._id, apt._id, 'appointment_request', {
      to: patient.email,
      patient_first_name: patient.first_name,
      appointment_date: new Date(appointment_date).toLocaleDateString(undefined, { dateStyle: 'medium' }),
      appointment_time,
    });
  }
  const populated = await Appointment.findById(apt._id)
    .populate('doctor_id', 'first_name last_name specialization email')
    .populate('patient_id', 'first_name last_name');
  res.status(201).json(populated);
}

async function listAppointments(req, res) {
  const list = await Appointment.find({ patient_id: req.auth.sub })
    .populate('doctor_id', 'first_name last_name specialization phone')
    .sort({ appointment_date: -1 });
  res.json(list);
}

async function listReports(req, res) {
  const list = await MedicalReport.find({ patient_id: req.auth.sub })
    .populate('doctor_id', 'first_name last_name specialization')
    .populate('appointment_id')
    .sort({ createdAt: -1 });
  res.json(list);
}

async function getReportPdf(req, res) {
  const report = await MedicalReport.findOne({ _id: req.params.id, patient_id: req.auth.sub }).populate(
    'doctor_id',
    'first_name last_name'
  );
  if (!report) return res.status(404).json({ message: 'Report not found' });
  const patient = await Patient.findById(req.auth.sub);
  const dr = report.doctor_id;
  const dxParts = [report.diagnosis, report.diagnosis_notes].filter((s) => s && String(s).trim());
  const rel = await buildMedicalReportPdf({
    patientName: `${patient.first_name} ${patient.last_name}`,
    doctorName: dr ? `Dr. ${dr.first_name} ${dr.last_name}` : 'BMC',
    diagnosis: dxParts.length ? dxParts.join('\n\n') : '',
    treatment: report.treatment_notes,
    createdAt: report.createdAt,
  });
  const abs = path.join(__dirname, '..', rel.replace(/^\//, ''));
  res.download(abs, `bmc-report-${report._id}.pdf`, (err) => {
    if (err && !res.headersSent) res.status(500).json({ message: 'Download failed' });
    try {
      if (fs.existsSync(abs)) fs.unlinkSync(abs);
    } catch (_) {}
  });
}

async function listPrescriptions(req, res) {
  const reports = await MedicalReport.find({ patient_id: req.auth.sub }).select('_id');
  const ids = reports.map((r) => r._id);
  const list = await Prescription.find({ report_id: { $in: ids } })
    .populate({ path: 'report_id', populate: { path: 'doctor_id', select: 'first_name last_name' } })
    .sort({ createdAt: -1 });
  res.json(list);
}

function prescriptionFilePath(pdfRel) {
  if (!pdfRel) return null;
  return path.join(__dirname, '..', pdfRel.replace(/^\//, ''));
}

async function downloadPrescription(req, res) {
  const reports = await MedicalReport.find({ patient_id: req.auth.sub });
  const reportIds = reports.map((r) => r._id);
  const rx = await Prescription.findOne({ _id: req.params.id, report_id: { $in: reportIds } });
  if (!rx || !rx.pdf_file) return res.status(404).json({ message: 'Prescription PDF not found' });
  const abs = prescriptionFilePath(rx.pdf_file);
  if (!abs || !fs.existsSync(abs)) return res.status(404).json({ message: 'File missing' });
  res.download(abs, `bmc-prescription-${rx._id}.pdf`);
}

async function updatePatientProfile(req, res) {
  const allowed = ['first_name', 'last_name', 'phone', 'date_of_birth', 'gender', 'address'];
  const updates = {};
  for (const k of allowed) {
    if (req.body[k] !== undefined) updates[k] = req.body[k];
  }
  if (updates.date_of_birth) updates.date_of_birth = new Date(updates.date_of_birth);
  const p = await Patient.findByIdAndUpdate(req.auth.sub, updates, { new: true }).select('-password');
  res.json(p);
}

module.exports = {
  browseDoctors,
  listDoctorSpecialties,
  doctorProfile,
  doctorAvailability,
  bookAppointment,
  listAppointments,
  listReports,
  getReportPdf,
  listPrescriptions,
  downloadPrescription,
  updatePatientProfile,
};
