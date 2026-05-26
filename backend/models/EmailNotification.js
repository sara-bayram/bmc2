const mongoose = require('mongoose');

const emailNotificationSchema = new mongoose.Schema(
  {
    patient_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    appointment_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    email_type: { type: String, required: true },
    sent_at: { type: Date, default: Date.now },
    status: { type: String, enum: ['sent', 'failed', 'skipped'], default: 'sent' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmailNotification', emailNotificationSchema);
