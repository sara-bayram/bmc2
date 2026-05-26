const mongoose = require('mongoose');

/** Singleton row: key `landing` holds JSON for public home page (admin-editable). */
const siteContentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'landing' },
    content: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SiteContent', siteContentSchema);
