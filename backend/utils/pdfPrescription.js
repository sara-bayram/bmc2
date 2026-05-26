const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const uploadsDir = path.join(__dirname, '..', 'uploads', 'prescriptions');

function ensureDir() {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

function buildPrescriptionPdf({ patientName, doctorName, prescriptionText, createdAt }) {
  ensureDir();
  const filename = `rx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}.pdf`;
  const filepath = path.join(uploadsDir, filename);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);
    doc.fontSize(20).text('Bayram Medical Center', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text('Prescription', { align: 'center' });
    doc.moveDown(2);
    doc.fontSize(11);
    doc.text(`Date: ${createdAt.toISOString().slice(0, 10)}`);
    doc.moveDown();
    doc.text(`Patient: ${patientName}`);
    doc.text(`Prescribing physician: ${doctorName}`);
    doc.moveDown();
    doc.fontSize(12).text('Instructions / medications:', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11).text(prescriptionText || '', { align: 'left' });
    doc.end();
    stream.on('finish', () => resolve(`/uploads/prescriptions/${filename}`));
    stream.on('error', reject);
  });
}

module.exports = { buildPrescriptionPdf, uploadsDir };
