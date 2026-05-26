const mongoose = require('mongoose');

const medicalReportSchema = new mongoose.Schema(
  {
    appointment_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true,
    },
    doctor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    patient_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    diagnosis: { type: String, default: '' },
    diagnosis_notes: { type: String, default: '' },
    treatment_notes: { type: String, default: '' },
    visibility_status: { type: String, default: 'private' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MedicalReport', medicalReportSchema);
