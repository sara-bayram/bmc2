const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const DoctorSchedule = require('../models/DoctorSchedule');
const { generateScheduleSlots } = require('../utils/scheduleGenerator');
const Appointment = require('../models/Appointment');
const MedicalReport = require('../models/MedicalReport');
const Prescription = require('../models/Prescription');
const ResearchPost = require('../models/ResearchPost');
const Patient = require('../models/Patient');
const { logActivity } = require('../utils/activity');
const { eligibilityForHomepage } = require('../utils/doctorFeatured');
const { notifyPatientEmail } = require('../utils/email');
const { buildPrescriptionPdf } = require('../utils/pdfPrescription');
const path = require('path');
const fs = require('fs');

async function getProfile(req, res) {
  const doc = await Doctor.findById(req.auth.sub).select('-password');
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json(doc);
}

async function updateProfile(req, res) {
  const allowed = [
    'first_name',
    'last_name',
    'phone',
    'specialization',
    'qualification',
    'bio',
    'research_interests',
    'profile_image',
  ];
  const updates = {};
  for (const k of allowed) {
    if (req.body[k] !== undefined) updates[k] = req.body[k];
  }
  let doc = await Doctor.findByIdAndUpdate(req.auth.sub, updates, { new: true }).select('-password');
  if (doc?.is_featured && eligibilityForHomepage(doc)) {
    doc = await Doctor.findByIdAndUpdate(req.auth.sub, { is_featured: false }, { new: true }).select('-password');
  }
  await logActivity('doctor_profile_updated', { actorRole: 'doctor', actorId: req.auth.sub });
  res.json(doc);
}

async function uploadProfileImage(req, res) {
  if (!req.file) return res.status(400).json({ message: 'No file' });
  const url = `/uploads/profiles/${req.file.filename}`;
  const doc = await Doctor.findByIdAndUpdate(req.auth.sub, { profile_image: url }, { new: true }).select('-password');
  res.json(doc);
}

async function listSchedules(req, res) {
  const list = await DoctorSchedule.find({ doctor_id: req.auth.sub }).sort({ available_day: 1, start_time: 1 });
  res.json(list);
}

async function createSchedule(req, res) {
  const { available_day, start_time, end_time, slot_status, slot_kind } = req.body;
  if (!available_day || !start_time || !end_time) {
    return res.status(400).json({ message: 'available_day, start_time, end_time required' });
  }
  const kind = slot_kind === 'block' ? 'block' : 'window';
  const row = await DoctorSchedule.create({
    doctor_id: req.auth.sub,
    available_day,
    start_time,
    end_time,
    slot_status: slot_status || 'open',
    slot_kind: kind,
  });
  res.status(201).json(row);
}

async function updateSchedule(req, res) {
  const row = await DoctorSchedule.findOne({ _id: req.params.id, doctor_id: req.auth.sub });
  if (!row) return res.status(404).json({ message: 'Not found' });
  const { available_day, start_time, end_time, slot_status, slot_kind } = req.body;
  if (available_day !== undefined) row.available_day = available_day;
  if (start_time !== undefined) row.start_time = start_time;
  if (end_time !== undefined) row.end_time = end_time;
  if (slot_status !== undefined) row.slot_status = slot_status;
  if (slot_kind === 'block' || slot_kind === 'window') row.slot_kind = slot_kind;
  await row.save();
  res.json(row);
}

async function deleteSchedule(req, res) {
  const r = await DoctorSchedule.deleteOne({ _id: req.params.id, doctor_id: req.auth.sub });
  if (!r.deletedCount) return res.status(404).json({ message: 'Not found' });
  res.json({ ok: true });
}

async function previewScheduleGeneration(req, res) {
  try {
    const slots = generateScheduleSlots(req.body);
    res.json({ slots, count: slots.length });
  } catch (e) {
    res.status(400).json({ message: e.message || 'Invalid schedule parameters' });
  }
}

async function generateSchedulesFromRules(req, res) {
  const { available_day, replace_existing: replaceExisting = true } = req.body || {};
  if (!available_day) {
    return res.status(400).json({ message: 'available_day required' });
  }
  try {
    const slots = generateScheduleSlots(req.body);
    if (slots.length === 0) {
      return res.status(400).json({
        message: 'No visit slots fit in that window with the breaks you defined. Try a wider window or shorter breaks.',
      });
    }
    if (replaceExisting) {
      await DoctorSchedule.deleteMany({ doctor_id: req.auth.sub, available_day });
    }
    await DoctorSchedule.insertMany(
      slots.map((s) => ({
        doctor_id: req.auth.sub,
        ...s,
      }))
    );
    const list = await DoctorSchedule.find({ doctor_id: req.auth.sub }).sort({ available_day: 1, start_time: 1 });
    res.status(201).json({ created: slots.length, schedules: list });
  } catch (e) {
    res.status(400).json({ message: e.message || 'Could not generate schedule' });
  }
}

async function listAppointments(req, res) {
  const q = { doctor_id: req.auth.sub };
  if (req.query.status) q.status = req.query.status;
  const list = await Appointment.find(q)
    .populate('patient_id', 'first_name last_name email phone')
    .sort({ appointment_date: -1, appointment_time: -1 });
  res.json(list);
}

/** Query: year, month (1-12) — this doctor's bookings + weekly availability for the calendar UI */
async function calendarData(req, res) {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) != null ? Number(req.query.month) : now.getMonth() + 1;
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  const [appointments, schedules] = await Promise.all([
    Appointment.find({
      doctor_id: req.auth.sub,
      appointment_date: { $gte: start, $lte: end },
    })
      .populate('patient_id', 'first_name last_name email phone')
      .sort({ appointment_date: 1, appointment_time: 1 })
      .lean(),
    DoctorSchedule.find({ doctor_id: req.auth.sub }).sort({ available_day: 1, start_time: 1 }).lean(),
  ]);
  res.json({ year, month, appointments, schedules });
}

async function updateAppointmentStatus(req, res) {
  const { status } = req.body;
  if (!['confirmed', 'rejected', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const apt = await Appointment.findOne({ _id: req.params.id, doctor_id: req.auth.sub }).populate('patient_id');
  if (!apt) return res.status(404).json({ message: 'Not found' });
  apt.status = status;
  await apt.save();
  await logActivity('appointment_status_changed', {
    actorRole: 'doctor',
    actorId: req.auth.sub,
    meta: { appointmentId: apt._id, status },
  });
  const patient = apt.patient_id;
  if (patient && patient.email) {
    const type = status === 'confirmed' ? 'appointment_confirmed' : status === 'rejected' ? 'appointment_rejected' : 'appointment_update';
    await notifyPatientEmail(patient._id, apt._id, type, {
      to: patient.email,
      patient_first_name: patient.first_name,
      appointment_date: apt.appointment_date.toLocaleDateString(undefined, { dateStyle: 'medium' }),
      appointment_time: apt.appointment_time,
      status_label: status,
      detail_message: `Your appointment on ${apt.appointment_date.toISOString().slice(0, 10)} at ${apt.appointment_time} is now ${status}.`,
    });
  }
  const populated = await Appointment.findById(apt._id).populate('patient_id', 'first_name last_name email phone');
  res.json(populated);
}

async function patientHistory(req, res) {
  const patientId = req.params.patientId;
  const hasLink = await Appointment.exists({
    patient_id: patientId,
    doctor_id: req.auth.sub,
    status: { $in: ['confirmed', 'completed', 'pending'] },
  });
  if (!hasLink) {
    return res.status(403).json({ message: 'No care relationship with this patient' });
  }
  const [patient, appointments, reports] = await Promise.all([
    Patient.findById(patientId).select('-password'),
    Appointment.find({ patient_id: patientId, doctor_id: req.auth.sub }).sort({ appointment_date: -1 }),
    MedicalReport.find({ patient_id: patientId }).populate('doctor_id', 'first_name last_name').sort({ createdAt: -1 }),
  ]);
  if (!patient) return res.status(404).json({ message: 'Patient not found' });
  res.json({ patient, appointments, reports });
}

/** Distinct patients this doctor has seen (non-cancelled / non-rejected appointments), with visit summary */
async function listVisitedPatients(req, res) {
  const apts = await Appointment.find({
    doctor_id: req.auth.sub,
    status: { $in: ['confirmed', 'completed', 'pending'] },
  })
    .populate('patient_id', 'first_name last_name email phone date_of_birth gender address')
    .sort({ appointment_date: -1, appointment_time: -1 })
    .lean();

  const byPatient = new Map();
  for (const a of apts) {
    const p = a.patient_id;
    if (!p || !p._id) continue;
    const id = String(p._id);
    if (!byPatient.has(id)) {
      byPatient.set(id, {
        patient: p,
        lastVisit: {
          _id: a._id,
          appointment_date: a.appointment_date,
          appointment_time: a.appointment_time,
          status: a.status,
          reason: a.reason || '',
        },
        visitCount: 0,
      });
    }
    byPatient.get(id).visitCount += 1;
  }

  const ids = [...byPatient.keys()].map((id) => new mongoose.Types.ObjectId(id));
  const reports = await MedicalReport.find({
    doctor_id: req.auth.sub,
    patient_id: { $in: ids },
  })
    .sort({ createdAt: -1 })
    .lean();

  const latestReportByPatient = new Map();
  for (const r of reports) {
    const pid = String(r.patient_id);
    if (!latestReportByPatient.has(pid)) latestReportByPatient.set(pid, r);
  }

  const list = [...byPatient.entries()].map(([patientId, v]) => ({
    patient: v.patient,
    visit_count: v.visitCount,
    last_visit: v.lastVisit,
    latest_report: latestReportByPatient.get(patientId) || null,
  }));

  list.sort((a, b) => {
    const da = a.last_visit?.appointment_date ? new Date(a.last_visit.appointment_date).getTime() : 0;
    const db = b.last_visit?.appointment_date ? new Date(b.last_visit.appointment_date).getTime() : 0;
    return db - da;
  });

  res.json(list);
}

async function createMedicalReport(req, res) {
  const { appointment_id, diagnosis, diagnosis_notes, treatment_notes } = req.body;
  if (!appointment_id) return res.status(400).json({ message: 'appointment_id required' });
  const apt = await Appointment.findOne({
    _id: appointment_id,
    doctor_id: req.auth.sub,
    status: { $in: ['confirmed', 'completed'] },
  });
  if (!apt) return res.status(400).json({ message: 'Invalid appointment for this doctor' });
  const existing = await MedicalReport.findOne({ appointment_id });
  if (existing) return res.status(409).json({ message: 'Report already exists for this appointment' });
  const report = await MedicalReport.create({
    appointment_id,
    doctor_id: req.auth.sub,
    patient_id: apt.patient_id,
    diagnosis: typeof diagnosis === 'string' ? diagnosis.trim() : '',
    diagnosis_notes: diagnosis_notes || '',
    treatment_notes: treatment_notes || '',
    visibility_status: 'private',
  });
  if (apt.status === 'confirmed') {
    apt.status = 'completed';
    await apt.save();
  }
  await logActivity('medical_report_created', { actorRole: 'doctor', actorId: req.auth.sub, meta: { reportId: report._id } });
  res.status(201).json(report);
}

async function listMyReports(req, res) {
  const list = await MedicalReport.find({ doctor_id: req.auth.sub })
    .populate('patient_id', 'first_name last_name email')
    .populate('appointment_id')
    .sort({ createdAt: -1 });
  res.json(list);
}

async function createPrescription(req, res) {
  const { report_id, prescription_text } = req.body;
  if (!report_id || !prescription_text) {
    return res.status(400).json({ message: 'report_id and prescription_text required' });
  }
  const report = await MedicalReport.findOne({ _id: report_id, doctor_id: req.auth.sub });
  if (!report) return res.status(404).json({ message: 'Report not found' });
  const existing = await Prescription.findOne({ report_id });
  if (existing) return res.status(409).json({ message: 'Prescription already exists' });
  const [doctor, patient] = await Promise.all([
    Doctor.findById(req.auth.sub),
    Patient.findById(report.patient_id),
  ]);
  const pdfRel = await buildPrescriptionPdf({
    patientName: `${patient.first_name} ${patient.last_name}`,
    doctorName: `Dr. ${doctor.first_name} ${doctor.last_name}`,
    prescriptionText: prescription_text,
    createdAt: new Date(),
  });
  const rx = await Prescription.create({
    report_id,
    prescription_text,
    pdf_file: pdfRel,
  });
  await logActivity('prescription_created', { actorRole: 'doctor', actorId: req.auth.sub, meta: { prescriptionId: rx._id } });
  res.status(201).json(rx);
}

async function listResearch(req, res) {
  const list = await ResearchPost.find({ doctor_id: req.auth.sub }).sort({ createdAt: -1 });
  res.json(list);
}

async function createResearch(req, res) {
  const { title, content, category } = req.body;
  if (!title) return res.status(400).json({ message: 'title required' });
  const file_attachment = req.file ? `/uploads/research/${req.file.filename}` : '';
  const post = await ResearchPost.create({
    doctor_id: req.auth.sub,
    title,
    content: content || '',
    category: category || '',
    file_attachment,
  });
  await logActivity('research_post_created', { actorRole: 'doctor', actorId: req.auth.sub });
  res.status(201).json(post);
}

async function updateResearch(req, res) {
  const post = await ResearchPost.findOne({ _id: req.params.id, doctor_id: req.auth.sub });
  if (!post) return res.status(404).json({ message: 'Not found' });
  const { title, content, category } = req.body;
  if (title !== undefined) post.title = title;
  if (content !== undefined) post.content = content;
  if (category !== undefined) post.category = category;
  if (req.file) post.file_attachment = `/uploads/research/${req.file.filename}`;
  await post.save();
  res.json(post);
}

async function deleteResearch(req, res) {
  const post = await ResearchPost.findOne({ _id: req.params.id, doctor_id: req.auth.sub });
  if (!post) return res.status(404).json({ message: 'Not found' });
  if (post.file_attachment) {
    const fp = path.join(__dirname, '..', post.file_attachment.replace(/^\//, ''));
    try {
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    } catch (_) {}
  }
  await post.deleteOne();
  res.json({ ok: true });
}

module.exports = {
  getProfile,
  updateProfile,
  uploadProfileImage,
  listSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  previewScheduleGeneration,
  generateSchedulesFromRules,
  listAppointments,
  calendarData,
  updateAppointmentStatus,
  patientHistory,
  listVisitedPatients,
  createMedicalReport,
  listMyReports,
  createPrescription,
  listResearch,
  createResearch,
  updateResearch,
  deleteResearch,
};
