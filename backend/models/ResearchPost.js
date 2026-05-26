const mongoose = require('mongoose');

const researchPostSchema = new mongoose.Schema(
  {
    doctor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, default: '' },
    category: { type: String, default: '' },
    file_attachment: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ResearchPost', researchPostSchema);
