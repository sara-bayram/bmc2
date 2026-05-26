const mongoose = require('mongoose');

const doctorScheduleSchema = new mongoose.Schema(
  {
    doctor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    available_day: { type: String, required: true },
    start_time: { type: String, required: true },
    end_time: { type: String, required: true },
    slot_status: { type: String, enum: ['open', 'blocked'], default: 'open' },
    /** window: patient UI steps through this range in fixed increments; block: one appointment per row */
    slot_kind: { type: String, enum: ['window', 'block'], default: 'window' },
  },
  { timestamps: true }
);

doctorScheduleSchema.index({ doctor_id: 1, available_day: 1 });

module.exports = mongoose.model('DoctorSchedule', doctorScheduleSchema);
