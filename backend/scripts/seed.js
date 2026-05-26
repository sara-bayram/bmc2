/**
 * Seeds deterministic test data for BMC API / UI (Lebanese-style demo names & copy).
 * Run: npm run seed (from backend/)
 * Password for all seed.* accounts (except admin from .env): BmcTest_Seed#2026
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const path = require('path');

const Admin = require('../models/Admin');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const DoctorSchedule = require('../models/DoctorSchedule');
const Appointment = require('../models/Appointment');
const MedicalReport = require('../models/MedicalReport');
const Prescription = require('../models/Prescription');
const ResearchPost = require('../models/ResearchPost');

const { buildPrescriptionPdf } = require('../utils/pdfPrescription');

const SEED_PASSWORD = 'BmcTest_Seed#2026';

const EMAILS = {
  doctor: 'seed_doctor@bmc.test',
  doctor2: 'seed_doctor2@bmc.test',
  pending: 'seed_pending@bmc.test',
  rejectMe: 'reject_me@bmc.test',
  patient: 'seed_patient@bmc.test',
  patient2: 'seed_patient2@bmc.test',
  patient3: 'seed_patient3@bmc.test',
};

async function hash(pw) {
  return bcrypt.hash(pw, 10);
}

async function ensureAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@bmc.local').toLowerCase();
  const plain = process.env.SEED_ADMIN_PASSWORD || 'admin123';
  let a = await Admin.findOne({ email });
  if (!a) {
    a = await Admin.create({
      first_name: process.env.SEED_ADMIN_FIRST_NAME || 'System',
      last_name: process.env.SEED_ADMIN_LAST_NAME || 'Admin',
      email,
      password: await hash(plain),
    });
    console.log('Created admin:', email);
  }
  return { email, password: plain };
}

async function ensureDoctor(email, extra = {}) {
  const passwordHash = await hash(SEED_PASSWORD);
  let d = await Doctor.findOne({ email });
  if (!d) {
    d = await Doctor.create({
      first_name: extra.first_name || 'Seed',
      last_name: extra.last_name || email.split('@')[0].replace(/[._]/g, ' '),
      email,
      password: passwordHash,
      phone: extra.phone || '+961 3 000 000',
      specialization: extra.specialization || 'General Practice',
      qualification: extra.qualification || 'MD, Lebanese University Faculty of Medical Sciences',
      bio: extra.bio || 'Physician registered with the Lebanese Order of Physicians; practice focused on community-based care.',
      research_interests: extra.research_interests || 'Primary care in Lebanon',
      approval_status: extra.approval_status || 'approved',
      is_active: true,
    });
    console.log('Created doctor:', email, extra.approval_status || 'approved');
  } else {
    d.password = passwordHash;
    d.approval_status = extra.approval_status ?? d.approval_status;
    d.is_active = true;
    Object.assign(d, extra);
    await d.save();
    console.log('Updated doctor:', email, d.approval_status);
  }
  return d;
}

const SEED_PATIENTS = [
  {
    email: EMAILS.patient,
    first_name: 'Rita',
    last_name: 'Haddad',
    phone: '+961 3 654 119',
    gender: 'Female',
    address: 'Mar Mikhaël, Achrafieh, Beirut',
    date_of_birth: new Date('1988-07-22'),
  },
  {
    email: EMAILS.patient2,
    first_name: 'Georges',
    last_name: 'Nassar',
    phone: '+961 3 881 204',
    gender: 'Male',
    address: 'Zouk Mikael, Keserwan',
    date_of_birth: new Date('1975-11-03'),
  },
  {
    email: EMAILS.patient3,
    first_name: 'Nour',
    last_name: 'El Hajj',
    phone: '+961 70 903 441',
    gender: 'Female',
    address: 'Mina, Tripoli',
    date_of_birth: new Date('1992-04-18'),
  },
];

async function ensurePatientRecord(profile) {
  const { email, ...rest } = profile;
  const passwordHash = await hash(SEED_PASSWORD);
  let p = await Patient.findOne({ email });
  if (!p) {
    p = await Patient.create({
      email,
      password: passwordHash,
      is_active: true,
      phone: '',
      gender: '',
      address: '',
      ...rest,
    });
    console.log('Created patient:', email);
  } else {
    p.password = passwordHash;
    p.is_active = true;
    Object.assign(p, rest);
    await p.save();
    console.log('Updated patient:', email);
  }
  return p;
}

async function resetSeedPatientData(patientId) {
  const apts = await Appointment.find({ patient_id: patientId });
  const aptIds = apts.map((a) => a._id);
  const reports = await MedicalReport.find({ appointment_id: { $in: aptIds } });
  const reportIds = reports.map((r) => r._id);
  await Prescription.deleteMany({ report_id: { $in: reportIds } });
  await MedicalReport.deleteMany({ _id: { $in: reportIds } });
  await Appointment.deleteMany({ patient_id: patientId });
  console.log('Cleared prior seed patient appointments & reports.');
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI missing in .env');
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected for seed.');

  const adminCreds = await ensureAdmin();

  const doctor = await ensureDoctor(EMAILS.doctor, {
    approval_status: 'approved',
    first_name: 'Samir',
    last_name: 'Khoury',
    phone: '+961 3 812 445',
    specialization: 'Internal Medicine',
    qualification: 'MD, Saint Joseph University Faculty of Medicine (USJ), Beirut',
    bio: 'Internist with hospital and outpatient experience in Beirut; emphasis on hypertension, diabetes, and preventive care.',
    research_interests: 'Cardiometabolic risk in urban Lebanese adults',
  });
  await ensureDoctor(EMAILS.doctor2, {
    approval_status: 'approved',
    first_name: 'Layla',
    last_name: 'Hamadeh',
    phone: '+961 70 214 903',
    specialization: 'Family Medicine',
    qualification: 'MD, American University of Beirut Faculty of Medicine',
    bio: 'Family physician serving patients across Greater Beirut; antenatal care, pediatrics, and chronic disease follow-up.',
    research_interests: 'Continuity of care in primary health centers',
  });
  await ensureDoctor(EMAILS.pending, {
    approval_status: 'pending',
    first_name: 'Karim',
    last_name: 'Mansour',
    phone: '+961 76 551 028',
    specialization: 'Emergency Medicine',
    qualification: 'MD, Lebanese University Faculty of Medical Sciences',
    bio: 'Emergency medicine physician; recently relocated to Beirut and awaiting credential review.',
    research_interests: 'Triage protocols in overcrowded ED settings',
  });
  await ensureDoctor(EMAILS.rejectMe, {
    approval_status: 'pending',
    first_name: 'Nadim',
    last_name: 'Saad',
    phone: '+961 71 448 902',
    specialization: 'General Surgery',
    qualification: 'MD, Damascus University Faculty of Medicine (licensure documentation under review)',
    bio: 'Surgeon applying for staff privileges; profile used for admin rejection workflow testing only.',
    research_interests: 'Surgical site infection surveillance',
  });

  const patients = [];
  for (const prof of SEED_PATIENTS) {
    patients.push(await ensurePatientRecord(prof));
  }
  const patient = patients[0];
  for (const p of patients) {
    await resetSeedPatientData(p._id);
  }

  await DoctorSchedule.deleteMany({ doctor_id: doctor._id });
  await DoctorSchedule.insertMany([
    { doctor_id: doctor._id, available_day: 'Monday', start_time: '09:00', end_time: '12:00', slot_status: 'open' },
    { doctor_id: doctor._id, available_day: 'Wednesday', start_time: '13:00', end_time: '17:00', slot_status: 'open' },
  ]);
  console.log('Schedules created for seed doctor.');

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(12, 0, 0, 0);
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(10, 30, 0, 0);

  const aptPending = await Appointment.create({
    patient_id: patient._id,
    doctor_id: doctor._id,
    appointment_date: tomorrow,
    appointment_time: '14:00',
    status: 'pending',
    reason: 'Blood pressure check and medication review',
  });

  const aptConfirmed = await Appointment.create({
    patient_id: patient._id,
    doctor_id: doctor._id,
    appointment_date: nextWeek,
    appointment_time: '10:30',
    status: 'confirmed',
    reason: 'Follow-up after recent lipid panel and liver enzymes',
  });

  const pastRita = new Date();
  pastRita.setDate(pastRita.getDate() - 21);
  pastRita.setHours(9, 0, 0, 0);
  const aptRitaPast = await Appointment.create({
    patient_id: patient._id,
    doctor_id: doctor._id,
    appointment_date: pastRita,
    appointment_time: '09:15',
    status: 'completed',
    reason: 'Chronic follow-up — blood pressure and lipids',
  });

  const patient2 = patients[1];
  const pastG = new Date();
  pastG.setDate(pastG.getDate() - 10);
  pastG.setHours(14, 0, 0, 0);
  const aptGeorges = await Appointment.create({
    patient_id: patient2._id,
    doctor_id: doctor._id,
    appointment_date: pastG,
    appointment_time: '14:30',
    status: 'completed',
    reason: 'New-onset epigastric discomfort and reflux symptoms',
  });

  const patient3 = patients[2];
  const pastN = new Date();
  pastN.setDate(pastN.getDate() - 35);
  pastN.setHours(11, 0, 0, 0);
  const aptNour = await Appointment.create({
    patient_id: patient3._id,
    doctor_id: doctor._id,
    appointment_date: pastN,
    appointment_time: '11:00',
    status: 'completed',
    reason: 'Fatigue and mild iron deficiency on recent CBC',
  });

  console.log(
    'Appointments created:',
    aptPending._id,
    aptConfirmed._id,
    aptRitaPast._id,
    aptGeorges._id,
    aptNour._id
  );

  const report = await MedicalReport.create({
    appointment_id: aptConfirmed._id,
    doctor_id: doctor._id,
    patient_id: patient._id,
    diagnosis: 'Essential hypertension; mixed dyslipidemia',
    diagnosis_notes:
      'BP today acceptable on home log. LDL slightly above goal; triglycerides borderline. No symptoms of angina.',
    treatment_notes:
      'Reinforced low-salt diet and regular walking. Continue antihypertensive and statin as prescribed; repeat labs in 8–12 weeks.',
    visibility_status: 'private',
  });

  await MedicalReport.create({
    appointment_id: aptRitaPast._id,
    doctor_id: doctor._id,
    patient_id: patient._id,
    diagnosis: 'Controlled hypertension; follow-up stable',
    diagnosis_notes:
      'Patient adherent to meds. Discussed reducing manakish and processed meats; prefers Mediterranean-style home cooking.',
    treatment_notes: 'Continue current antihypertensive. Encourage 30 minutes brisk walk, Hamra–Corniche when traffic allows.',
    visibility_status: 'private',
  });

  await MedicalReport.create({
    appointment_id: aptGeorges._id,
    doctor_id: doctor._id,
    patient_id: patient2._id,
    diagnosis: 'GERD (gastroesophageal reflux disease), likely mild',
    diagnosis_notes:
      'Burning retrosternal discomfort worse after late dinners; no alarm features. Works long hours in Jounieh office.',
    treatment_notes:
      'PPI trial 4–8 weeks, smaller evening meals, elevate head of bed. Return if dysphagia, weight loss, or melena.',
    visibility_status: 'private',
  });

  await MedicalReport.create({
    appointment_id: aptNour._id,
    doctor_id: doctor._id,
    patient_id: patient3._id,
    diagnosis: 'Iron deficiency anemia, mild; likely menorrhagia vs nutrition',
    diagnosis_notes:
      'Hb 10.8 g/dL, ferritin low. Diet modest in red meat; heavy menses reported. No GI bleeding symptoms.',
    treatment_notes:
      'Oral iron supplementation with vitamin C, dietary counseling. GYN referral suggested in Tripoli for cycle evaluation.',
    visibility_status: 'private',
  });

  const pdfRel = await buildPrescriptionPdf({
    patientName: `${patient.first_name} ${patient.last_name}`,
    doctorName: `Dr. ${doctor.first_name} ${doctor.last_name}`,
    prescriptionText:
      'Amlodipine 5 mg — one tablet once daily in the morning.\nAtorvastatin 20 mg — one tablet every evening after dinner.',
    createdAt: new Date(),
  });

  await Prescription.create({
    report_id: report._id,
    prescription_text:
      'Amlodipine 5 mg — one tablet once daily in the morning.\nAtorvastatin 20 mg — one tablet every evening after dinner.',
    pdf_file: pdfRel,
  });
  console.log('Medical report + prescription created.');

  await ResearchPost.deleteMany({ doctor_id: doctor._id });
  await ResearchPost.create({
    doctor_id: doctor._id,
    title: 'Type 2 diabetes screening in Beirut primary care — early observations',
    content:
      'We reviewed screening practices among adults 35–65 in two urban clinics. Many patients had not had an HbA1c in over 18 months despite risk factors. Sharing preliminary notes ahead of a fuller quality-improvement cycle.',
    category: 'Public health',
  });
  console.log('Research post created.');

  await Doctor.updateOne(
    { email: EMAILS.pending },
    { $set: { approval_status: 'pending', approved_by: null, approved_at: null } }
  );
  await Doctor.updateOne(
    { email: EMAILS.rejectMe },
    { $set: { approval_status: 'pending', approved_by: null, approved_at: null } }
  );

  console.log('\n========== SEED COMPLETE ==========');
  console.log('Admin login: use SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD from .env');
  console.log('  ', adminCreds.email);
  console.log('Seed accounts (password for all):', SEED_PASSWORD);
  console.log('  Patients:', EMAILS.patient, EMAILS.patient2, EMAILS.patient3);
  console.log('  Doctor (approved):', EMAILS.doctor);
  console.log('  Doctor 2 (approved):', EMAILS.doctor2);
  console.log('  Doctor (pending approval):', EMAILS.pending);
  console.log('  Doctor (for reject test):', EMAILS.rejectMe);
  console.log('===================================\n');

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
