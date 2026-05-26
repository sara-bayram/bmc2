const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const dir = path.join(__dirname, '..', 'uploads', 'reports');

function ensureDir() {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function buildMedicalReportPdf({ patientName, doctorName, diagnosis, treatment, createdAt }) {
  ensureDir();
  const filename = `report_${Date.now()}_${Math.random().toString(36).slice(2, 9)}.pdf`;
  const filepath = path.join(dir, filename);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);
    doc.fontSize(20).text('Bayram Medical Center', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text('Medical Report', { align: 'center' });
    doc.moveDown(2);
    doc.fontSize(11);
    doc.text(`Date: ${createdAt.toISOString().slice(0, 10)}`);
    doc.moveDown();
    doc.text(`Patient: ${patientName}`);
    doc.text(`Physician: ${doctorName}`);
    doc.moveDown();
    doc.fontSize(12).text('Diagnosis', { underline: true });
    doc.fontSize(11).text(diagnosis || '—');
    doc.moveDown();
    doc.fontSize(12).text('Treatment / notes', { underline: true });
    doc.fontSize(11).text(treatment || '—');
    doc.end();
    stream.on('finish', () => resolve(`/uploads/reports/${filename}`));
    stream.on('error', reject);
  });
}

module.exports = { buildMedicalReportPdf };
