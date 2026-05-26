/**
 * Hits every BMC API route with valid tokens. Requires: npm run seed && npm start
 * Usage: npm run test:api
 * Optional: RESTORE_ROUNDTRIP=1 — backup then restore from that file (reloads DB from snapshot)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE = (process.env.API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const API = `${BASE}/api`;

const SEED_PASSWORD = 'BmcTest_Seed#2026';
const EMAILS = {
  doctor: 'seed_doctor@bmc.test',
  pending: 'seed_pending@bmc.test',
  rejectMe: 'reject_me@bmc.test',
  patient: 'seed_patient@bmc.test',
};

const results = { pass: 0, fail: 0, skips: 0 };
function ok(name) {
  results.pass++;
  console.log('  ✓', name);
}
function fail(name, err) {
  results.fail++;
  console.error('  ✗', name, err?.response?.data || err?.message || err);
}
function skip(name, reason) {
  results.skips++;
  console.log('  ○ skip:', name, reason || '');
}

async function req(method, url, { token, data, params, responseType, headers } = {}) {
  const h = { ...(headers || {}) };
  if (token) h.Authorization = `Bearer ${token}`;
  return axios({ method, url: `${API}${url}`, data, params, responseType, headers: h, validateStatus: () => true });
}

async function must(status, name, promise) {
  try {
    const res = await promise;
    if (res.status === status) {
      ok(name);
      return res;
    }
    fail(name, { status: res.status, data: res.data });
  } catch (e) {
    fail(name, e);
  }
  return null;
}

async function main() {
  console.log('\n=== BMC API test suite ===');
  console.log('Target:', API, '\n');

  let adminT;
  let doctorT;
  let patientT;
  let pendingDoctorToken;
  let pendingDoctorId;
  let rejectDoctorId;
  let seedPatientId;
  let seedDoctorId;
  let patientBookedAppointmentId;
  let backupFilename;
  let newReportId;
  let newResearchId;

  await must(200, 'GET /health', req('get', '/health'));
  await must(401, 'GET /auth/me without token', req('get', '/auth/me'));
  await must(400, 'POST /auth/login missing body', req('post', '/auth/login', { data: {} }));
  await must(401, 'POST /auth/login bad password', req('post', '/auth/login', { data: { email: EMAILS.patient, password: 'nope' } }));

  const ts = Date.now();
  await must(
    201,
    'POST /auth/register/patient',
    req('post', '/auth/register/patient', {
      data: {
        first_name: 'Api',
        last_name: 'Patient',
        email: `api_patient_${ts}@bmc.test`,
        password: 'TempReg123!',
        phone: '555',
      },
    })
  );
  await must(
    201,
    'POST /auth/register/doctor',
    req('post', '/auth/register/doctor', {
      data: {
        first_name: 'Api',
        last_name: 'Doctor',
        email: `api_doctor_${ts}@bmc.test`,
        password: 'TempReg123!',
        specialization: 'Test',
      },
    })
  );

  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.error('SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD required in .env');
    process.exit(1);
  }

  const loginAdmin = await must(200, 'POST /auth/login admin', req('post', '/auth/login', { data: { email: adminEmail, password: adminPassword } }));
  if (loginAdmin) adminT = loginAdmin.data.token;

  await must(200, 'GET /auth/me admin', req('get', '/auth/me', { token: adminT }));

  await must(200, 'GET /admin/stats', req('get', '/admin/stats', { token: adminT }));

  const pendingRes = await must(200, 'GET /admin/doctors/pending', req('get', '/admin/doctors/pending', { token: adminT }));
  if (pendingRes?.data?.length) {
    const rejectD = pendingRes.data.find((d) => d.email === EMAILS.rejectMe);
    const pendD = pendingRes.data.find((d) => d.email === EMAILS.pending);
    rejectDoctorId = rejectD?._id;
    pendingDoctorId = pendD?._id;
  }

  if (rejectDoctorId) {
    await must(200, 'PATCH /admin/doctors/:id/reject', req('patch', `/admin/doctors/${rejectDoctorId}/reject`, { token: adminT, data: {} }));
  } else skip('PATCH reject', 'reject_me not pending');

  if (pendingDoctorId) {
    await must(200, 'PATCH /admin/doctors/:id/approve', req('patch', `/admin/doctors/${pendingDoctorId}/approve`, { token: adminT, data: {} }));
  } else skip('PATCH approve', 'seed_pending not pending');

  const usersRes = await must(200, 'GET /admin/users', req('get', '/admin/users', { token: adminT }));
  if (usersRes?.data?.patients?.length) {
    const p = usersRes.data.patients.find((x) => x.email === EMAILS.patient);
    if (p?._id) {
      seedPatientId = p._id;
      await must(200, 'PATCH /admin/users/patient/:id/active', req('patch', `/admin/users/patient/${p._id}/active`, { token: adminT, data: { is_active: true } }));
    }
  }
  if (usersRes?.data?.doctors?.length) {
    const d = usersRes.data.doctors.find((x) => x.email === EMAILS.doctor);
    if (d?._id) seedDoctorId = d._id;
  }

  await must(200, 'GET /admin/activity', req('get', '/admin/activity', { token: adminT }));
  const now = new Date();
  await must(200, 'GET /admin/calendar', req('get', '/admin/calendar', { token: adminT, params: { year: now.getFullYear(), month: now.getMonth() + 1 } }));

  const backupRes = await must(200, 'POST /admin/backup', req('post', '/admin/backup', { token: adminT }));
  if (backupRes?.data?.filename) backupFilename = backupRes.data.filename;

  if (process.env.RESTORE_ROUNDTRIP === '1' && backupFilename) {
    const fp = path.join(__dirname, '..', 'uploads', 'backups', backupFilename);
    if (fs.existsSync(fp)) {
      const json = JSON.parse(fs.readFileSync(fp, 'utf8'));
      await must(200, 'POST /admin/restore', req('post', '/admin/restore', { token: adminT, data: json }));
      const reAdmin = await req('post', '/auth/login', { data: { email: adminEmail, password: adminPassword } });
      if (reAdmin.status === 200) adminT = reAdmin.data.token;
      ok('re-login admin after restore');
    } else skip('POST /admin/restore', 'backup file missing');
  } else {
    skip('POST /admin/restore', 'set RESTORE_ROUNDTRIP=1 for round-trip');
  }

  // --- Patient ---
  const loginPat = await must(200, 'POST /auth/login patient', req('post', '/auth/login', { data: { email: EMAILS.patient, password: SEED_PASSWORD } }));
  if (loginPat) patientT = loginPat.data.token;

  await must(403, 'GET /admin/users as patient', req('get', '/admin/users', { token: patientT }));

  await must(200, 'GET /auth/me patient', req('get', '/auth/me', { token: patientT }));
  await must(200, 'GET /patient/doctors', req('get', '/patient/doctors', { token: patientT }));
  await must(200, 'GET /patient/specialties', req('get', '/patient/specialties', { token: patientT }));

  const drListRes = await req('get', '/patient/doctors', { token: patientT });
  const doc = drListRes.data?.find((x) => x.email === EMAILS.doctor) || drListRes.data?.[0];
  if (doc?._id) {
    await must(200, 'GET /patient/doctors/:id', req('get', `/patient/doctors/${doc._id}`, { token: patientT }));
    await must(200, 'GET /patient/doctors/:id/availability', req('get', `/patient/doctors/${doc._id}/availability`, { token: patientT }));
    await must(200, 'PUT /patient/profile', req('put', '/patient/profile', { token: patientT, data: { phone: '+19995550123' } }));

    const bookRes = await must(201, 'POST /patient/appointments', req('post', '/patient/appointments', { token: patientT, data: { doctor_id: doc._id, appointment_date: new Date(Date.now() + 864e5 * 5).toISOString().slice(0, 10), appointment_time: '15:30', reason: 'API test booking' } }));
    if (bookRes?.data?._id) patientBookedAppointmentId = bookRes.data._id;
  } else fail('patient doctor flows', 'no doctor in directory');

  await must(200, 'GET /patient/appointments', req('get', '/patient/appointments', { token: patientT }));
  const reportsRes = await must(200, 'GET /patient/reports', req('get', '/patient/reports', { token: patientT }));
  const rxRes = await must(200, 'GET /patient/prescriptions', req('get', '/patient/prescriptions', { token: patientT }));

  const firstReportId = reportsRes?.data?.[0]?._id;
  if (firstReportId) {
    await must(200, 'GET /patient/reports/:id/pdf', req('get', `/patient/reports/${firstReportId}/pdf`, { token: patientT, responseType: 'arraybuffer' }));
  } else skip('GET /patient/reports/:id/pdf', 'no reports');

  const firstRxId = rxRes?.data?.[0]?._id;
  if (firstRxId) {
    await must(200, 'GET /patient/prescriptions/:id/pdf', req('get', `/patient/prescriptions/${firstRxId}/pdf`, { token: patientT, responseType: 'arraybuffer' }));
  } else skip('GET /patient/prescriptions/:id/pdf', 'no prescriptions');

  await must(403, 'GET /doctor/profile as patient', req('get', '/doctor/profile', { token: patientT }));

  // --- Doctor ---
  const loginDoc = await must(200, 'POST /auth/login doctor', req('post', '/auth/login', { data: { email: EMAILS.doctor, password: SEED_PASSWORD } }));
  if (loginDoc) doctorT = loginDoc.data.token;

  await must(200, 'GET /doctor/profile', req('get', '/doctor/profile', { token: doctorT }));
  await must(200, 'PUT /doctor/profile', req('put', '/doctor/profile', { token: doctorT, data: { bio: 'Updated via API test.' } }));

  const imgFd = new FormData();
  imgFd.append('image', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'), { filename: 'pixel.png', contentType: 'image/png' });
  await must(
    200,
    'POST /doctor/profile/image',
    axios.post(`${API}/doctor/profile/image`, imgFd, {
      headers: { ...imgFd.getHeaders(), Authorization: `Bearer ${doctorT}` },
      validateStatus: () => true,
    })
  );

  await must(200, 'GET /doctor/schedules', req('get', '/doctor/schedules', { token: doctorT }));
  {
    const nowC = new Date();
    await must(200, 'GET /doctor/calendar', req('get', '/doctor/calendar', { token: doctorT, params: { year: nowC.getFullYear(), month: nowC.getMonth() + 1 } }));
  }

  const newSch = await must(201, 'POST /doctor/schedules', req('post', '/doctor/schedules', { token: doctorT, data: { available_day: 'Friday', start_time: '10:00', end_time: '11:00' } }));
  if (newSch?.data?._id) {
    const sid = newSch.data._id;
    await must(200, 'PUT /doctor/schedules/:id', req('put', `/doctor/schedules/${sid}`, { token: doctorT, data: { end_time: '11:30' } }));
    await must(200, 'DELETE /doctor/schedules/:id', req('delete', `/doctor/schedules/${sid}`, { token: doctorT }));
  }

  await must(200, 'GET /doctor/patients/visited', req('get', '/doctor/patients/visited', { token: doctorT }));

  if (seedPatientId) {
    await must(200, 'GET /doctor/patients/:id/history', req('get', `/doctor/patients/${seedPatientId}/history`, { token: doctorT }));
  } else skip('GET /doctor/patients/:id/history', 'no seed patient id');

  let confirmTargetId = patientBookedAppointmentId;
  if (confirmTargetId) {
    await must(200, 'PATCH /doctor/appointments/:id/status confirmed', req('patch', `/doctor/appointments/${confirmTargetId}/status`, { token: doctorT, data: { status: 'confirmed' } }));
  } else {
    const allA = await req('get', '/doctor/appointments', { token: doctorT });
    const pend = allA.data?.find((a) => a.status === 'pending');
    if (pend) {
      confirmTargetId = pend._id;
      await must(200, 'PATCH /doctor/appointments/:id/status confirmed', req('patch', `/doctor/appointments/${confirmTargetId}/status`, { token: doctorT, data: { status: 'confirmed' } }));
    } else skip('PATCH confirm appointment', 'no pending appointment');
  }

  if (confirmTargetId) {
    const rep = await must(201, 'POST /doctor/reports', req('post', '/doctor/reports', { token: doctorT, data: { appointment_id: confirmTargetId, diagnosis_notes: 'API dx', treatment_notes: 'API tx' } }));
    if (rep?.data?._id) newReportId = rep.data._id;
  } else skip('POST /doctor/reports', 'no appointment to attach');

  await must(200, 'GET /doctor/reports', req('get', '/doctor/reports', { token: doctorT }));

  const rxReportId = newReportId;
  if (rxReportId) {
    await must(201, 'POST /doctor/prescriptions', req('post', '/doctor/prescriptions', { token: doctorT, data: { report_id: rxReportId, prescription_text: 'API Rx line' } }));
  } else skip('POST /doctor/prescriptions', 'no fresh report id');

  await must(200, 'GET /doctor/research', req('get', '/doctor/research', { token: doctorT }));

  const resFd = new FormData();
  resFd.append('title', 'API research');
  resFd.append('content', 'Hello from test');
  resFd.append('category', 'Test');
  resFd.append('attachment', Buffer.from('%PDF-1.4 test'), { filename: 'note.pdf', contentType: 'application/pdf' });
  const resPost = await must(201, 'POST /doctor/research', axios.post(`${API}/doctor/research`, resFd, { headers: { ...resFd.getHeaders(), Authorization: `Bearer ${doctorT}` }, validateStatus: () => true }));
  if (resPost?.data?._id) newResearchId = resPost.data._id;

  if (newResearchId) {
    const updFd = new FormData();
    updFd.append('title', 'API research updated');
    updFd.append('content', 'Updated');
    await must(
      200,
      'PUT /doctor/research/:id',
      axios.put(`${API}/doctor/research/${newResearchId}`, updFd, {
        headers: { ...updFd.getHeaders(), Authorization: `Bearer ${doctorT}` },
        validateStatus: () => true,
      })
    );
    await must(200, 'DELETE /doctor/research/:id', req('delete', `/doctor/research/${newResearchId}`, { token: doctorT }));
  }

  const rejectApt = await req('get', '/doctor/appointments', { token: doctorT });
  const toReject = rejectApt.data?.find((a) => a.status === 'pending');
  if (toReject) {
    await must(200, 'PATCH /doctor/appointments/:id/status rejected', req('patch', `/doctor/appointments/${toReject._id}/status`, { token: doctorT, data: { status: 'rejected' } }));
  } else skip('PATCH appointment rejected', 'no extra pending');

  const lp = await req('post', '/auth/login', { data: { email: EMAILS.pending, password: SEED_PASSWORD } });
  if (lp.status === 200) {
    ok('POST /auth/login newly approved doctor');
    pendingDoctorToken = lp.data.token;
    await must(200, 'GET /doctor/profile (approved pending)', req('get', '/doctor/profile', { token: pendingDoctorToken }));
  } else fail('POST /auth/login newly approved doctor', lp.data);

  console.log('\n--- Summary ---');
  console.log('Passed:', results.pass, ' Failed:', results.fail, ' Skipped:', results.skips);
  if (results.fail > 0) process.exit(1);
  console.log('All executed tests passed.\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
