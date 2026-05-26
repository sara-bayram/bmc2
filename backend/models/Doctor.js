const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    first_name: { type: String, required: true, trim: true },
    last_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, default: '' },
    specialization: { type: String, default: '' },
    qualification: { type: String, default: '' },
    bio: { type: String, default: '' },
    research_interests: { type: String, default: '' },
    profile_image: { type: String, default: '' },
    approval_status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    approved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    approved_at: { type: Date, default: null },
    is_active: { type: Boolean, default: true },
    is_featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
