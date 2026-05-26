const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const DoctorSchedule = require('../models/DoctorSchedule');
const ActivityLog = require('../models/ActivityLog');
const EmailNotification = require('../models/EmailNotification');
const ResearchPost = require('../models/ResearchPost');
const Admin = require('../models/Admin');
const MedicalReport = require('../models/MedicalReport');
const Prescription = require('../models/Prescription');
const SiteContent = require('../models/SiteContent');
const { logActivity } = require('../utils/activity');
const { sendMail } = require('../utils/email');
const { canSetFeaturedFlag } = require('../utils/doctorFeatured');

async function cascadeDeleteDoctor(doctorId) {
  const appts = await Appointment.find({ doctor_id: doctorId }).select('_id').lean();
  const apptIds = appts.map((a) => a._id);
  await EmailNotification.deleteMany({ appointment_id: { $in: apptIds } });
  await ResearchPost.deleteMany({ doctor_id: doctorId });
  await DoctorSchedule.deleteMany({ doctor_id: doctorId });
  const reports = await MedicalReport.find({ doctor_id: doctorId }).select('_id').lean();
  const reportIds = reports.map((r) => r._id);
  if (reportIds.length) {
    await Prescription.deleteMany({ report_id: { $in: reportIds } });
  }
  await MedicalReport.deleteMany({ doctor_id: doctorId });
  await Appointment.deleteMany({ doctor_id: doctorId });
  await Doctor.findByIdAndDelete(doctorId);
}

async function cascadeDeletePatient(patientId) {
  await EmailNotification.deleteMany({ patient_id: patientId });
  const reports = await MedicalReport.find({ patient_id: patientId }).select('_id').lean();
  const reportIds = reports.map((r) => r._id);
  if (reportIds.length) {
    await Prescription.deleteMany({ report_id: { $in: reportIds } });
  }
  await MedicalReport.deleteMany({ patient_id: patientId });
  await Appointment.deleteMany({ patient_id: patientId });
  await Patient.findByIdAndDelete(patientId);
}

async function listPendingDoctors(_req, res) {
  const list = await Doctor.find({ approval_status: 'pending' })
    .select('-password')
    .sort({ createdAt: -1 });
  res.json(list);
}

async function approveDoctor(req, res) {
  const { id } = req.params;
  const doc = await Doctor.findById(id);
  if (!doc) return res.status(404).json({ message: 'Doctor not found' });
  const wantFeatured = req.body?.is_featured === true;
  if (wantFeatured) {
    const preview = { ...doc.toObject(), approval_status: 'approved', is_active: doc.is_active !== false };
    const err = canSetFeaturedFlag(preview);
    if (err) return res.status(400).json({ message: err });
  }
  doc.approval_status = 'approved';
  doc.approved_by = req.auth.sub;
  doc.approved_at = new Date();
  if (wantFeatured) doc.is_featured = true;
  await doc.save();
  await logActivity('doctor_approved', { actorRole: 'admin', actorId: req.auth.sub, meta: { doctorId: id } });
  await sendMail({
    to: doc.email,
    template: 'doctor_approved',
    params: {
      doctor_first_name: doc.first_name,
      doctor_last_name: doc.last_name,
      app_url: process.env.CLIENT_URL || 'http://localhost:3000',
    },
  });
  const out = doc.toObject();
  delete out.password;
  res.json(out);
}

async function rejectDoctor(req, res) {
  const { id } = req.params;
  const doc = await Doctor.findById(id);
  if (!doc) return res.status(404).json({ message: 'Doctor not found' });
  doc.approval_status = 'rejected';
  doc.approved_by = req.auth.sub;
  doc.approved_at = new Date();
  await doc.save();
  await logActivity('doctor_rejected', { actorRole: 'admin', actorId: req.auth.sub, meta: { doctorId: id } });
  await sendMail({
    to: doc.email,
    template: 'doctor_rejected',
    params: {
      doctor_first_name: doc.first_name,
      doctor_last_name: doc.last_name,
    },
  });
  res.json({ message: 'Doctor rejected' });
}

async function listUsers(_req, res) {
  const [patients, doctors] = await Promise.all([
    Patient.find().select('-password').sort({ createdAt: -1 }).lean(),
    Doctor.find().select('-password').sort({ createdAt: -1 }).lean(),
  ]);
  res.json({ patients, doctors });
}

async function setUserActive(req, res) {
  const { type, id } = req.params;
  const { is_active } = req.body;
  if (typeof is_active !== 'boolean') {
    return res.status(400).json({ message: 'is_active boolean required' });
  }
  if (type === 'patient') {
    const p = await Patient.findByIdAndUpdate(id, { is_active }, { new: true }).select('-password');
    if (!p) return res.status(404).json({ message: 'Patient not found' });
    await logActivity('patient_active_toggled', { actorRole: 'admin', actorId: req.auth.sub, meta: { id, is_active } });
    return res.json(p);
  }
  if (type === 'doctor') {
    const patch = is_active === false ? { is_active, is_featured: false } : { is_active };
    const d = await Doctor.findByIdAndUpdate(id, patch, { new: true }).select('-password');
    if (!d) return res.status(404).json({ message: 'Doctor not found' });
    await logActivity('doctor_active_toggled', { actorRole: 'admin', actorId: req.auth.sub, meta: { id, is_active } });
    return res.json(d);
  }
  return res.status(400).json({ message: 'type must be patient or doctor' });
}

async function updateDoctorFeatured(req, res) {
  const { id } = req.params;
  if (typeof req.body?.is_featured !== 'boolean') {
    return res.status(400).json({ message: 'is_featured boolean required' });
  }
  const doc = await Doctor.findById(id);
  if (!doc) return res.status(404).json({ message: 'Doctor not found' });
  const next = req.body.is_featured;
  if (next) {
    const err = canSetFeaturedFlag(doc);
    if (err) return res.status(400).json({ message: err });
  }
  doc.is_featured = next;
  await doc.save();
  const out = doc.toObject();
  delete out.password;
  await logActivity('doctor_featured_toggled', {
    actorRole: 'admin',
    actorId: req.auth.sub,
    meta: { doctorId: id, is_featured: next },
  });
  res.json(out);
}

async function createDoctorByAdmin(req, res) {
  const {
    first_name,
    last_name,
    email,
    password,
    phone,
    specialization,
    qualification,
    bio,
    research_interests,
    profile_image,
    approval_status,
    is_active,
    is_featured,
  } = req.body;
  if (!first_name || !last_name || !email || !password) {
    return res.status(400).json({ message: 'first_name, last_name, email, and password are required' });
  }
  const emailNorm = String(email).toLowerCase().trim();
  const exists = await Doctor.findOne({ email: emailNorm });
  if (exists) return res.status(409).json({ message: 'Email already registered' });
  const status = ['pending', 'approved', 'rejected'].includes(approval_status) ? approval_status : 'approved';
  const hash = await bcrypt.hash(String(password), 10);
  const payload = {
    first_name: String(first_name).trim(),
    last_name: String(last_name).trim(),
    email: emailNorm,
    password: hash,
    phone: phone ?? '',
    specialization: specialization ?? '',
    qualification: qualification ?? '',
    bio: bio ?? '',
    research_interests: research_interests ?? '',
    profile_image: profile_image ?? '',
    approval_status: status,
    is_active: is_active !== false,
    is_featured: false,
  };
  if (status === 'approved') {
    payload.approved_by = req.auth.sub;
    payload.approved_at = new Date();
  }
  const doctor = await Doctor.create(payload);
  if (is_featured === true) {
    const err = canSetFeaturedFlag(doctor);
    if (!err) {
      doctor.is_featured = true;
      await doctor.save();
    }
  }
  const out = doctor.toObject();
  delete out.password;
  await logActivity('doctor_created_by_admin', {
    actorRole: 'admin',
    actorId: req.auth.sub,
    meta: { doctorId: String(doctor._id) },
  });
  res.status(201).json(out);
}

async function updateDoctorByAdmin(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid id' });
  const doctor = await Doctor.findById(id);
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

  const {
    first_name,
    last_name,
    email,
    password,
    phone,
    specialization,
    qualification,
    bio,
    research_interests,
    profile_image,
    approval_status,
    is_active,
    is_featured,
  } = req.body;

  if (first_name != null) doctor.first_name = String(first_name).trim();
  if (last_name != null) doctor.last_name = String(last_name).trim();
  if (email != null) {
    const emailNorm = String(email).toLowerCase().trim();
    const taken = await Doctor.findOne({ email: emailNorm, _id: { $ne: doctor._id } });
    if (taken) return res.status(409).json({ message: 'Email already in use' });
    doctor.email = emailNorm;
  }
  if (password != null && String(password).length > 0) {
    doctor.password = await bcrypt.hash(String(password), 10);
  }
  if (phone != null) doctor.phone = phone;
  if (specialization != null) doctor.specialization = specialization;
  if (qualification != null) doctor.qualification = qualification;
  if (bio != null) doctor.bio = bio;
  if (research_interests != null) doctor.research_interests = research_interests;
  if (profile_image != null) doctor.profile_image = profile_image;

  if (approval_status != null) {
    if (!['pending', 'approved', 'rejected'].includes(approval_status)) {
      return res.status(400).json({ message: 'Invalid approval_status' });
    }
    const prev = doctor.approval_status;
    doctor.approval_status = approval_status;
    if (approval_status === 'approved' && prev !== 'approved') {
      doctor.approved_by = req.auth.sub;
      doctor.approved_at = new Date();
    }
  }

  if (typeof is_active === 'boolean') {
    doctor.is_active = is_active;
  }

  if (doctor.approval_status !== 'approved' || doctor.is_active === false) {
    doctor.is_featured = false;
  } else if (typeof is_featured === 'boolean') {
    if (is_featured) {
      const err = canSetFeaturedFlag({ ...doctor.toObject(), is_featured: true });
      if (err) return res.status(400).json({ message: err });
    }
    doctor.is_featured = is_featured;
  }

  await doctor.save();
  const out = doctor.toObject();
  delete out.password;
  await logActivity('doctor_updated_by_admin', {
    actorRole: 'admin',
    actorId: req.auth.sub,
    meta: { doctorId: id },
  });
  res.json(out);
}

async function deleteDoctorByAdmin(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid id' });
  const doc = await Doctor.findById(id).select('_id');
  if (!doc) return res.status(404).json({ message: 'Doctor not found' });
  await cascadeDeleteDoctor(id);
  await logActivity('doctor_deleted', { actorRole: 'admin', actorId: req.auth.sub, meta: { doctorId: id } });
  res.json({ message: 'Doctor deleted' });
}

async function createPatientByAdmin(req, res) {
  const { first_name, last_name, email, password, phone, date_of_birth, gender, address, is_active } = req.body;
  if (!first_name || !last_name || !email || !password) {
    return res.status(400).json({ message: 'first_name, last_name, email, and password are required' });
  }
  const emailNorm = String(email).toLowerCase().trim();
  const exists = await Patient.findOne({ email: emailNorm });
  if (exists) return res.status(409).json({ message: 'Email already registered' });
  const hash = await bcrypt.hash(String(password), 10);
  const patient = await Patient.create({
    first_name: String(first_name).trim(),
    last_name: String(last_name).trim(),
    email: emailNorm,
    password: hash,
    phone: phone ?? '',
    date_of_birth: date_of_birth && String(date_of_birth).trim() ? new Date(date_of_birth) : null,
    gender: gender ?? '',
    address: address ?? '',
    is_active: is_active !== false,
  });
  const out = patient.toObject();
  delete out.password;
  await logActivity('patient_created_by_admin', {
    actorRole: 'admin',
    actorId: req.auth.sub,
    meta: { patientId: String(patient._id) },
  });
  res.status(201).json(out);
}

async function updatePatientByAdmin(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid id' });
  const patient = await Patient.findById(id);
  if (!patient) return res.status(404).json({ message: 'Patient not found' });

  const { first_name, last_name, email, password, phone, date_of_birth, gender, address, is_active } = req.body;
  if (first_name != null) patient.first_name = String(first_name).trim();
  if (last_name != null) patient.last_name = String(last_name).trim();
  if (email != null) {
    const emailNorm = String(email).toLowerCase().trim();
    const taken = await Patient.findOne({ email: emailNorm, _id: { $ne: patient._id } });
    if (taken) return res.status(409).json({ message: 'Email already in use' });
    patient.email = emailNorm;
  }
  if (password != null && String(password).length > 0) {
    patient.password = await bcrypt.hash(String(password), 10);
  }
  if (phone != null) patient.phone = phone;
  if (date_of_birth !== undefined) {
    patient.date_of_birth = date_of_birth && String(date_of_birth).trim() ? new Date(date_of_birth) : null;
  }
  if (gender != null) patient.gender = gender;
  if (address != null) patient.address = address;
  if (typeof is_active === 'boolean') patient.is_active = is_active;

  await patient.save();
  const out = patient.toObject();
  delete out.password;
  await logActivity('patient_updated_by_admin', {
    actorRole: 'admin',
    actorId: req.auth.sub,
    meta: { patientId: id },
  });
  res.json(out);
}

async function deletePatientByAdmin(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid id' });
  const p = await Patient.findById(id).select('_id');
  if (!p) return res.status(404).json({ message: 'Patient not found' });
  await cascadeDeletePatient(id);
  await logActivity('patient_deleted', { actorRole: 'admin', actorId: req.auth.sub, meta: { patientId: id } });
  res.json({ message: 'Patient deleted' });
}

/** Dashboard KPIs: bookings, headcount, top doctors by visits, demand by specialization */
async function dashboardStats(_req, res) {
  const [
    appointmentTotal,
    patientTotal,
    doctorsApproved,
    doctorsPending,
    doctorsRejected,
    statusRows,
    byDoctor,
    specRows,
  ] = await Promise.all([
    Appointment.countDocuments(),
    Patient.countDocuments(),
    Doctor.countDocuments({ approval_status: 'approved' }),
    Doctor.countDocuments({ approval_status: 'pending' }),
    Doctor.countDocuments({ approval_status: 'rejected' }),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Appointment.aggregate([
      { $group: { _id: '$doctor_id', visits: { $sum: 1 } } },
      { $sort: { visits: -1 } },
      { $limit: 10 },
    ]),
    Appointment.aggregate([
      { $group: { _id: '$doctor_id', apptCount: { $sum: 1 } } },
      {
        $lookup: {
          from: Doctor.collection.collectionName,
          localField: '_id',
          foreignField: '_id',
          as: 'doc',
        },
      },
      { $unwind: { path: '$doc', preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          specKey: {
            $cond: [
              { $eq: [{ $ifNull: ['$doc', null] }, null] },
              'Unspecified',
              {
                $cond: [
                  { $in: [{ $ifNull: ['$doc.specialization', ''] }, ['', null]] },
                  'Unspecified',
                  '$doc.specialization',
                ],
              },
            ],
          },
        },
      },
      { $group: { _id: '$specKey', appointment_count: { $sum: '$apptCount' } } },
      { $sort: { appointment_count: -1 } },
      { $limit: 8 },
    ]),
  ]);

  const appointmentsByStatus = {};
  for (const row of statusRows) {
    appointmentsByStatus[row._id || 'unknown'] = row.count;
  }

  const doctorIds = byDoctor.map((r) => r._id).filter(Boolean);
  const doctorDocs = await Doctor.find({ _id: { $in: doctorIds } })
    .select('first_name last_name specialization approval_status')
    .lean();
  const dmap = Object.fromEntries(doctorDocs.map((d) => [String(d._id), d]));

  const topDoctorsByVisits = byDoctor.map((row) => {
    const d = dmap[String(row._id)] || {};
    return {
      doctor_id: row._id,
      visits: row.visits,
      first_name: d.first_name || '',
      last_name: d.last_name || '',
      specialization: d.specialization || '',
      approval_status: d.approval_status || '',
    };
  });

  const topSpecializations = specRows.map((r) => ({
    specialization: r._id || 'Unspecified',
    appointment_count: r.appointment_count,
  }));

  const leader = topDoctorsByVisits[0] || null;
  const topThreeForChart = topDoctorsByVisits.slice(0, 3);
  const maxVisits = topThreeForChart.length ? Math.max(...topThreeForChart.map((x) => x.visits), 1) : 1;

  res.json({
    counts: {
      appointments: appointmentTotal,
      patients: patientTotal,
      doctorsApproved,
      doctorsPending,
      doctorsRejected,
      appointmentsByStatus,
    },
    topDoctorsByVisits,
    topThreeForChart,
    maxVisitsForChart: maxVisits,
    topDoctor: leader,
    topSpecializations,
    mostWantedField: topSpecializations[0] || null,
  });
}

async function activityOverview(_req, res) {
  const [counts, recent] = await Promise.all([
    Promise.all([
      Patient.countDocuments(),
      Doctor.countDocuments({ approval_status: 'approved' }),
      Appointment.countDocuments(),
      ResearchPost.countDocuments(),
      EmailNotification.countDocuments(),
    ]),
    ActivityLog.find().sort({ createdAt: -1 }).limit(50).lean(),
  ]);
  res.json({
    counts: {
      patients: counts[0],
      approvedDoctors: counts[1],
      appointments: counts[2],
      researchPosts: counts[3],
      emailsLogged: counts[4],
    },
    recentActivity: recent,
  });
}

/** Query: year, month (1-12) — aggregates appointments + schedules for admin calendar */
async function calendarData(req, res) {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) != null ? Number(req.query.month) : now.getMonth() + 1;
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  const [appointments, schedules] = await Promise.all([
    Appointment.find({ appointment_date: { $gte: start, $lte: end } })
      .populate('patient_id', 'first_name last_name email')
      .populate('doctor_id', 'first_name last_name specialization')
      .sort({ appointment_date: 1 })
      .lean(),
    DoctorSchedule.find().populate('doctor_id', 'first_name last_name').lean(),
  ]);
  res.json({ year, month, appointments, schedules });
}

const backupDir = path.join(__dirname, '..', 'uploads', 'backups');

function ensureBackupDir() {
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
}

async function backupDatabase(req, res) {
  ensureBackupDir();
  const collections = {
    admins: await Admin.find().lean(),
    patients: await Patient.find().select('+password').lean(),
    doctors: await Doctor.find().select('+password').lean(),
    doctor_schedules: await DoctorSchedule.find().lean(),
    appointments: await Appointment.find().lean(),
    medical_reports: await MedicalReport.find().lean(),
    prescriptions: await Prescription.find().lean(),
    research_posts: await ResearchPost.find().lean(),
    email_notifications: await EmailNotification.find().lean(),
    activity_logs: await ActivityLog.find().lean(),
    site_contents: await SiteContent.find().lean(),
  };
  const name = `bmc_backup_${Date.now()}.json`;
  const fp = path.join(backupDir, name);
  fs.writeFileSync(fp, JSON.stringify({ exportedAt: new Date().toISOString(), ...collections }, null, 0));
  await logActivity('database_backup', { actorRole: 'admin', actorId: req.auth.sub, meta: { file: name } });
  res.json({ message: 'Backup written', filename: name, path: `/uploads/backups/${name}` });
}

async function restoreDatabase(req, res) {
  const data = req.body.collections && typeof req.body.collections === 'object' ? req.body.collections : req.body;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ message: 'Send the JSON backup file body (or { collections: {...} })' });
  }
  const models = {
    admins: Admin,
    patients: Patient,
    doctors: Doctor,
    doctor_schedules: DoctorSchedule,
    appointments: Appointment,
    medical_reports: MedicalReport,
    prescriptions: Prescription,
    research_posts: ResearchPost,
    email_notifications: EmailNotification,
    activity_logs: ActivityLog,
    site_contents: SiteContent,
  };
  for (const key of Object.keys(models)) {
    if (!Array.isArray(data[key])) continue;
    await models[key].deleteMany({});
    if (data[key].length) await models[key].insertMany(data[key]);
  }
  await logActivity('database_restore', { actorRole: 'admin', actorId: req.auth.sub });
  res.json({ message: 'Restore completed' });
}

module.exports = {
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
};
