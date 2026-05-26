const cron = require('node-cron');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const { notifyPatientEmail } = require('./email');

function startAppointmentReminderJob() {
  cron.schedule('0 8 * * *', async () => {
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const start = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
      const end = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 23, 59, 59, 999);
      const apts = await Appointment.find({
        appointment_date: { $gte: start, $lte: end },
        status: 'confirmed',
        reminder_sent_at: null,
      }).populate('patient_id');
      for (const apt of apts) {
        const patient = apt.patient_id;
        if (!patient?.email) continue;
        await notifyPatientEmail(patient._id, apt._id, 'appointment_reminder', {
          to: patient.email,
          patient_first_name: patient.first_name,
          appointment_date: apt.appointment_date.toLocaleDateString(undefined, { dateStyle: 'medium' }),
          appointment_time: apt.appointment_time,
        });
        apt.reminder_sent_at = new Date();
        await apt.save();
      }
    } catch (e) {
      console.error('Reminder cron error', e);
    }
  });
}

module.exports = { startAppointmentReminderJob };
