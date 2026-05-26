/**
 * Generates BMC-Management-API.postman_collection.json
 * Run: node postman/build-collection.js
 */
const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, 'BMC-Management-API.postman_collection.json');

const bearer = (varName) => [
  { key: 'Authorization', value: `Bearer {{${varName}}}`, type: 'text' },
  { key: 'Content-Type', value: 'application/json', type: 'text' },
];

function R(name, method, urlPath, opts = {}) {
  const item = {
    name,
    request: {
      method,
      header: opts.headers || [],
      url: `{{baseUrl}}${urlPath}`,
    },
  };
  if (opts.description) item.request.description = opts.description;
  if (opts.body !== undefined) {
    item.request.body = {
      mode: 'raw',
      raw: typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body, null, 2),
    };
    const hasCt = item.request.header.some((h) => h.key === 'Content-Type');
    if (!hasCt) item.request.header.push({ key: 'Content-Type', value: 'application/json', type: 'text' });
  }
  if (opts.tests) {
    item.event = [{ listen: 'test', script: { exec: opts.tests, type: 'text/javascript' } }];
  }
  return item;
}

const collection = {
  info: {
    name: 'BMC Management API',
    description:
      '**Bayram Medical Center** — MERN API. All protected routes expect `Authorization: Bearer <JWT>` only.\n\n**Setup:**\n1. Start MongoDB + `npm run dev` in `backend/`.\n2. Optional: `npm run seed` in `backend/` for test users.\n3. Set collection variables: `admin_email`, `admin_password` (from your `.env` SEED_ADMIN_*), and seed credentials if used.\n4. **Login** requests use only `email` + `password`; the API resolves admin / doctor / patient from the account.\n5. Run **Patient · List doctors** to auto-fill `doctor_id` when logged in as patient.\n\n**Email:** Configure EmailJS per `backend/emailjs-templates/README.md`.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:5000/api' },
    { key: 'token_admin', value: '' },
    { key: 'token_patient', value: '' },
    { key: 'token_doctor', value: '' },
    { key: 'admin_email', value: 'admin@bmc.com' },
    { key: 'admin_password', value: '' },
    { key: 'seed_patient_email', value: 'seed_patient@bmc.test' },
    { key: 'seed_patient_password', value: 'BmcTest_Seed#2026' },
    { key: 'seed_doctor_email', value: 'seed_doctor@bmc.test' },
    { key: 'seed_doctor_password', value: 'BmcTest_Seed#2026' },
    { key: 'doctor_id', value: '' },
    { key: 'patient_id', value: '' },
    { key: 'appointment_id', value: '' },
    { key: 'schedule_id', value: '' },
    { key: 'report_id', value: '' },
    { key: 'prescription_id', value: '' },
    { key: 'research_id', value: '' },
    { key: 'pending_doctor_id', value: '' },
  ],
  item: [
    {
      name: '00 Health',
      item: [
        R('GET Health', 'GET', '/health', {
          description: 'Public. Returns `{ ok, name }`.',
          tests: ["pm.test('Status 200', () => pm.response.code === 200);", "pm.test('JSON ok', () => pm.response.json().ok === true);"],
        }),
      ],
    },
    {
      name: '01 Auth',
      item: [
        R('GET Me (no token — expect 401)', 'GET', '/auth/me', {
          description: 'Should fail without `Authorization` header.',
          tests: ["pm.test('401 without token', () => pm.response.code === 401);"],
        }),
        R(
          'Login (Admin)',
          'POST',
          '/auth/login',
          {
            description: 'Body: `email`, `password` only. Saves `token_admin`.',
            body: { email: '{{admin_email}}', password: '{{admin_password}}' },
            tests: [
              "pm.test('200', () => pm.response.code === 200);",
              "if (pm.response.code === 200) { const j = pm.response.json(); pm.collectionVariables.set('token_admin', j.token); }",
            ],
          }
        ),
        R(
          'Login (Patient)',
          'POST',
          '/auth/login',
          {
            description: 'Uses seed patient credentials by default. Saves `token_patient`.',
            body: { email: '{{seed_patient_email}}', password: '{{seed_patient_password}}' },
            tests: [
              "pm.test('200', () => pm.response.code === 200);",
              "if (pm.response.code === 200) { const j = pm.response.json(); pm.collectionVariables.set('token_patient', j.token); pm.collectionVariables.set('patient_id', j.user._id); }",
            ],
          }
        ),
        R(
          'Login (Doctor)',
          'POST',
          '/auth/login',
          {
            description: 'Doctor must be **approved**. Saves `token_doctor`.',
            body: { email: '{{seed_doctor_email}}', password: '{{seed_doctor_password}}' },
            tests: [
              "pm.test('200', () => pm.response.code === 200);",
              "if (pm.response.code === 200) { const j = pm.response.json(); pm.collectionVariables.set('token_doctor', j.token); }",
            ],
          }
        ),
        R('GET Me (with token)', 'GET', '/auth/me', {
          description: 'Send after login; set header manually or duplicate request with bearer — use **Login** then this with `token_patient`.',
          headers: bearer('token_patient'),
          tests: ["pm.test('200', () => pm.response.code === 200);"],
        }),
        R(
          'Register patient (disposable)',
          'POST',
          '/auth/register/patient',
          {
            description: 'Creates patient; returns JWT. Change email to avoid duplicate 409.',
            body: {
              first_name: 'Postman',
              last_name: 'User',
              email: 'postman.test@bmc.local',
              password: 'TestPass123!',
              phone: '555',
            },
            tests: ["pm.test('201', () => pm.response.code === 201);"],
          }
        ),
        R(
          'Register doctor (pending)',
          'POST',
          '/auth/register/doctor',
          {
            description: 'Doctor stays pending until admin approves.',
            body: {
              first_name: 'Postman',
              last_name: 'Doctor',
              email: 'postman.doctor@bmc.local',
              password: 'TestPass123!',
              specialization: 'Dermatology',
            },
            tests: ["pm.test('201', () => pm.response.code === 201);"],
          }
        ),
      ],
    },
    {
      name: '02 Admin',
      description: 'Requires `token_admin`.',
      item: [
        R('List pending doctors', 'GET', '/admin/doctors/pending', {
          headers: bearer('token_admin'),
          description: 'Use first `_id` as `pending_doctor_id` for approve/reject.',
          tests: [
            "pm.test('200', () => pm.response.code === 200);",
            "const j = pm.response.json(); if (Array.isArray(j) && j[0]) pm.collectionVariables.set('pending_doctor_id', j[0]._id);",
          ],
        }),
        R('Approve doctor', 'PATCH', '/admin/doctors/{{pending_doctor_id}}/approve', {
          headers: bearer('token_admin'),
          body: {},
          description:
            'Set `pending_doctor_id` from pending list (or paste ObjectId). Optional body: `{ "is_featured": true }` only when the applicant already has profile image and specialization.',
        }),
        R('Reject doctor', 'PATCH', '/admin/doctors/{{pending_doctor_id}}/reject', {
          headers: bearer('token_admin'),
          body: {},
        }),
        R('Toggle doctor featured (homepage)', 'PATCH', '/admin/doctors/{{doctor_id}}/featured', {
          headers: bearer('token_admin'),
          body: { is_featured: true },
          description:
            'Approved doctors only. Requires profile image + specialization. Use `doctor_id` from List users or patient directory tests.',
        }),
        R('List users', 'GET', '/admin/users', { headers: bearer('token_admin') }),
        R('Dashboard stats', 'GET', '/admin/stats', {
          headers: bearer('token_admin'),
          description: 'KPIs: bookings, patients, doctors, top doctors by visits, specialization demand.',
          tests: ["pm.test('200', () => pm.response.code === 200);", "pm.test('has counts', () => { const j = pm.response.json(); pm.expect(j.counts).to.be.an('object'); });"],
        }),
        R('Toggle patient active', 'PATCH', '/admin/users/patient/{{patient_id}}/active', {
          headers: bearer('token_admin'),
          body: { is_active: true },
          description: 'Uses `patient_id` from patient login test.',
        }),
        R('Activity overview', 'GET', '/admin/activity', { headers: bearer('token_admin') }),
        R('Calendar (month)', 'GET', '/admin/calendar?year=2026&month=4', { headers: bearer('token_admin') }),
        R('Backup database', 'POST', '/admin/backup', { headers: bearer('token_admin'), body: {} }),
        R(
          'Restore database',
          'POST',
          '/admin/restore',
          {
            headers: bearer('token_admin'),
            body: '{\n  "exportedAt": "manual",\n  "admins": [],\n  "patients": [],\n  "doctors": [],\n  "doctor_schedules": [],\n  "appointments": [],\n  "medical_reports": [],\n  "prescriptions": [],\n  "research_posts": [],\n  "email_notifications": [],\n  "activity_logs": []\n}',
            description: '⚠️ **Destructive** — replaces collections. Normally POST the JSON file from backup. Empty arrays wipe data.',
          }
        ),
      ],
    },
    {
      name: '03 Patient',
      description: 'Requires `token_patient`.',
      item: [
        R('List doctors', 'GET', '/patient/doctors', {
          headers: bearer('token_patient'),
          tests: [
            "pm.test('200', () => pm.response.code === 200);",
            "const j = pm.response.json(); if (Array.isArray(j) && j[0]) pm.collectionVariables.set('doctor_id', j[0]._id);",
          ],
        }),
        R('Doctor profile + feed', 'GET', '/patient/doctors/{{doctor_id}}', {
          headers: bearer('token_patient'),
          description: 'Run **List doctors** first to set `doctor_id`.',
        }),
        R('Update profile', 'PUT', '/patient/profile', {
          headers: bearer('token_patient'),
          body: { phone: '+15555550100' },
        }),
        R('Book appointment', 'POST', '/patient/appointments', {
          headers: bearer('token_patient'),
          body: {
            doctor_id: '{{doctor_id}}',
            appointment_date: '2026-12-20',
            appointment_time: '10:00',
            reason: 'Postman test',
          },
          tests: [
            "if (pm.response.code === 201) { pm.collectionVariables.set('appointment_id', pm.response.json()._id); }",
          ],
        }),
        R('List appointments', 'GET', '/patient/appointments', { headers: bearer('token_patient') }),
        R('List reports', 'GET', '/patient/reports', { headers: bearer('token_patient') }),
        R('Download report PDF', 'GET', '/patient/reports/{{report_id}}/pdf', {
          headers: bearer('token_patient'),
          description: 'Paste `report_id` from list reports, or from seed data.',
        }),
        R('List prescriptions', 'GET', '/patient/prescriptions', {
          headers: bearer('token_patient'),
          tests: [
            "if (pm.response.code === 200) { const j = pm.response.json(); if (j[0]) pm.collectionVariables.set('prescription_id', j[0]._id); }",
          ],
        }),
        R('Download prescription PDF', 'GET', '/patient/prescriptions/{{prescription_id}}/pdf', {
          headers: bearer('token_patient'),
        }),
        R('RBAC: patient cannot list admin users (403)', 'GET', '/admin/users', {
          headers: bearer('token_patient'),
          description: 'Expect **403** when using patient JWT on admin route.',
          tests: ["pm.test('403 Forbidden', () => pm.response.code === 403);"],
        }),
      ],
    },
    {
      name: '04 Doctor',
      description: 'Requires approved doctor `token_doctor`. Multipart routes noted.',
      item: [
        R('Get profile', 'GET', '/doctor/profile', { headers: bearer('token_doctor') }),
        R('Update profile', 'PUT', '/doctor/profile', {
          headers: bearer('token_doctor'),
          body: { bio: 'Updated via Postman' },
        }),
        R(
          'Upload profile image',
          'POST',
          '/doctor/profile/image',
          {
            headers: [{ key: 'Authorization', value: 'Bearer {{token_doctor}}', type: 'text' }],
            description: 'Use Postman **form-data** key `image` (file). This JSON placeholder will not work — create a duplicate request as form-data in UI.',
            body: '{\n  "_note": "Switch body to form-data, key image = file"\n}',
          }
        ),
        R('List schedules', 'GET', '/doctor/schedules', {
          headers: bearer('token_doctor'),
          tests: [
            "if (pm.response.code === 200) { const j = pm.response.json(); if (j[0]) pm.collectionVariables.set('schedule_id', j[0]._id); }",
          ],
        }),
        R('Create schedule', 'POST', '/doctor/schedules', {
          headers: bearer('token_doctor'),
          body: { available_day: 'Tuesday', start_time: '09:00', end_time: '10:00' },
        }),
        R('Preview schedule (generator)', 'POST', '/doctor/schedules/preview', {
          headers: bearer('token_doctor'),
          body: {
            available_day: 'Monday',
            window_start: '08:00',
            window_end: '18:00',
            session_minutes: 30,
            gap_minutes: 5,
            planned_breaks: [{ start: '12:00', end: '13:00' }],
            replace_existing: true,
          },
        }),
        R('Generate schedule (save)', 'POST', '/doctor/schedules/generate', {
          headers: bearer('token_doctor'),
          body: {
            available_day: 'Monday',
            window_start: '08:00',
            window_end: '12:00',
            session_minutes: 30,
            gap_minutes: 5,
            planned_breaks: [],
            replace_existing: true,
          },
        }),
        R('Update schedule', 'PUT', '/doctor/schedules/{{schedule_id}}', {
          headers: bearer('token_doctor'),
          body: { end_time: '10:30' },
        }),
        R('Delete schedule', 'DELETE', '/doctor/schedules/{{schedule_id}}', { headers: bearer('token_doctor') }),
        R('Calendar (month)', 'GET', '/doctor/calendar?year=2026&month=4', {
          headers: bearer('token_doctor'),
          description: 'Your bookings in range + your weekly availability slots. Adjust `year` / `month` query params.',
          tests: ["pm.test('200', () => pm.response.code === 200);", "pm.test('shape', () => { const j = pm.response.json(); pm.expect(j).to.have.property('appointments'); pm.expect(j).to.have.property('schedules'); });"],
        }),
        R('List appointments', 'GET', '/doctor/appointments', {
          headers: bearer('token_doctor'),
          tests: [
            "if (pm.response.code === 200) { const j = pm.response.json(); const p = j.find(a => a.status === 'pending'); if (p) pm.collectionVariables.set('appointment_id', p._id); }",
          ],
        }),
        R('Set appointment status', 'PATCH', '/doctor/appointments/{{appointment_id}}/status', {
          headers: bearer('token_doctor'),
          body: { status: 'confirmed' },
          description: 'Valid: confirmed | rejected | completed | cancelled',
        }),
        R('Visited patients', 'GET', '/doctor/patients/visited', {
          headers: bearer('token_doctor'),
          description: 'Distinct patients with appointments (pending/confirmed/completed), last visit + latest report summary.',
        }),
        R('Patient history', 'GET', '/doctor/patients/{{patient_id}}/history', {
          headers: bearer('token_doctor'),
          description: 'Requires care relationship; use seed `patient_id` after booking.',
        }),
        R('Create medical report', 'POST', '/doctor/reports', {
          headers: bearer('token_doctor'),
          body: {
            appointment_id: '{{appointment_id}}',
            diagnosis: 'Postman short diagnosis',
            diagnosis_notes: 'Postman dx notes',
            treatment_notes: 'Postman tx',
          },
          tests: [
            "if (pm.response.code === 201) { pm.collectionVariables.set('report_id', pm.response.json()._id); }",
          ],
        }),
        R('List my reports', 'GET', '/doctor/reports', { headers: bearer('token_doctor') }),
        R('Create prescription', 'POST', '/doctor/prescriptions', {
          headers: bearer('token_doctor'),
          body: { report_id: '{{report_id}}', prescription_text: 'Take once daily.' },
        }),
        R('List research', 'GET', '/doctor/research', {
          headers: bearer('token_doctor'),
          tests: [
            "if (pm.response.code === 200) { const j = pm.response.json(); if (j[0]) pm.collectionVariables.set('research_id', j[0]._id); }",
          ],
        }),
        R(
          'Create research (multipart)',
          'POST',
          '/doctor/research',
          {
            headers: [{ key: 'Authorization', value: 'Bearer {{token_doctor}}', type: 'text' }],
            description: 'Use **form-data**: title, content, category, attachment (optional file).',
            body: '{\n  "_note": "Use form-data in Postman UI"\n}',
          }
        ),
        R('Update research', 'PUT', '/doctor/research/{{research_id}}', {
          headers: bearer('token_doctor'),
          body: { title: 'Updated title', content: 'Updated body' },
        }),
        R('Delete research', 'DELETE', '/doctor/research/{{research_id}}', { headers: bearer('token_doctor') }),
      ],
    },
  ],
};

// Fix duplicate Content-Type on login requests — remove default bearer content-type conflict
collection.item.forEach((folder) => {
  folder.item?.forEach((item) => {
    if (item.name?.startsWith('Login') && item.request?.method === 'POST' && item.request.url?.includes('/auth/login')) {
      item.request.header = [{ key: 'Content-Type', value: 'application/json', type: 'text' }];
    }
    if (item.name === 'Register patient (disposable)' || item.name === 'Register doctor (pending)') {
      item.request.header = [{ key: 'Content-Type', value: 'application/json', type: 'text' }];
    }
  });
});

fs.writeFileSync(out, JSON.stringify(collection, null, 2));
console.log('Wrote', out);
