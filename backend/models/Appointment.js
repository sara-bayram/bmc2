const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    appointment_date: { type: Date, required: true },
    appointment_time: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'],
      default: 'pending',
    },
    reason: { type: String, default: '' },
    reminder_sent_at: { type: Date, default: null },
  },
  { timestamps: true }
);

appointmentSchema.index({ doctor_id: 1, appointment_date: 1 });
appointmentSchema.index({ patient_id: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
