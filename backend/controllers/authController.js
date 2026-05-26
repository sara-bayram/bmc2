const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { signToken } = require('../utils/jwt');
const { logActivity } = require('../utils/activity');
const { notifyPatientEmail, sendMail } = require('../utils/email');

async function registerPatient(req, res) {
  try {
    const { first_name, last_name, email, password, phone, date_of_birth, gender, address } = req.body;
    if (!first_name || !last_name || !email || !password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const exists = await Patient.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const patient = await Patient.create({
      first_name,
      last_name,
      email,
      password: hash,
      phone,
      date_of_birth: date_of_birth || null,
      gender,
      address,
    });
    await logActivity('patient_registered', { actorRole: 'patient', actorId: patient._id });
    const token = signToken({ sub: String(patient._id), role: 'patient' });
    const p = patient.toObject();
    delete p.password;
    await notifyPatientEmail(patient._id, null, 'welcome', {
      to: patient.email,
      patient_first_name: patient.first_name,
      app_url: process.env.CLIENT_URL || 'http://localhost:3000',
    });
    res.status(201).json({ token, user: p, role: 'patient' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Registration failed' });
  }
}

async function registerDoctor(req, res) {
  try {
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
    } = req.body;
    if (!first_name || !last_name || !email || !password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const exists = await Doctor.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const doctor = await Doctor.create({
      first_name,
      last_name,
      email,
      password: hash,
      phone,
      specialization,
      qualification,
      bio,
      research_interests,
      approval_status: 'pending',
    });
    await logActivity('doctor_registered_pending', { actorRole: 'doctor', actorId: doctor._id });
    try {
      await sendMail({
        to: doctor.email,
        template: 'doctor_applied',
        params: {
          doctor_first_name: doctor.first_name,
          doctor_last_name: doctor.last_name,
        },
      });
    } catch (_) {}
    const d = doctor.toObject();
    delete d.password;
    res.status(201).json({
      message: 'Registration submitted. An administrator will review your application.',
      user: d,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Registration failed' });
  }
}

async function login(req, res) {
  try {
    const { email, password, role: roleHint } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }
    if (roleHint && !['admin', 'doctor', 'patient'].includes(roleHint)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const emailNorm = email.toLowerCase();
    const [admin, doctor, patient] = await Promise.all([
      Admin.findOne({ email: emailNorm }).select('+password'),
      Doctor.findOne({ email: emailNorm }).select('+password'),
      Patient.findOne({ email: emailNorm }).select('+password'),
    ]);
    const candidates = [];
    if (admin) candidates.push({ user: admin, role: 'admin' });
    if (doctor) candidates.push({ user: doctor, role: 'doctor' });
    if (patient) candidates.push({ user: patient, role: 'patient' });
    if (candidates.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    let pool = candidates;
    if (roleHint) {
      pool = candidates.filter((c) => c.role === roleHint);
      if (pool.length === 0) return res.status(401).json({ message: 'Invalid credentials' });
    }
    const valid = [];
    for (const { user, role } of pool) {
      const match = await bcrypt.compare(password, user.password);
      if (match) valid.push({ user, role });
    }
    if (valid.length === 0) return res.status(401).json({ message: 'Invalid credentials' });
    const priority = { admin: 0, doctor: 1, patient: 2 };
    valid.sort((a, b) => priority[a.role] - priority[b.role]);
    const { user, role } = valid[0];
    if (role !== 'admin' && user.is_active === false) {
      return res.status(403).json({ message: 'Account deactivated' });
    }
    if (role === 'doctor' && user.approval_status === 'rejected') {
      return res.status(403).json({ message: 'Your application was not approved' });
    }
    const token = signToken({ sub: String(user._id), role });
    const out = user.toObject();
    delete out.password;
    await logActivity('login', { actorRole: role, actorId: user._id });
    res.json({ token, user: out, role });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Login failed' });
  }
}

async function me(req, res) {
  try {
    const { sub, role } = req.auth;
    let user;
    if (role === 'admin') user = await Admin.findById(sub);
    else if (role === 'doctor') user = await Doctor.findById(sub);
    else if (role === 'patient') user = await Patient.findById(sub);
    else return res.status(400).json({ message: 'Unknown role' });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const out = user.toObject();
    delete out.password;
    res.json({ user: out, role });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Failed to load profile' });
  }
}

module.exports = { registerPatient, registerDoctor, login, me };
