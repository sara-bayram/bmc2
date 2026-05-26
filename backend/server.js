require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const { ensureSeedAdmin } = require('./utils/seedAdmin');
const { startAppointmentReminderJob } = require('./utils/appointmentReminders');

const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const patientRoutes = require('./routes/patientRoutes');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || true, credentials: true }));
app.use(express.json({ limit: '20mb' }));

const uploadsRoot = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsRoot));

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'BMC API' }));

app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/patient', patientRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => ensureSeedAdmin())
  .then(() => {
    startAppointmentReminderJob();
    app.listen(PORT, () => console.log(`BMC API listening on ${PORT}`));
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
