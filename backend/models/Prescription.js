const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema(
  {
    report_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalReport',
      required: true,
      unique: true,
    },
    prescription_text: { type: String, required: true },
    pdf_file: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Prescription', prescriptionSchema);
