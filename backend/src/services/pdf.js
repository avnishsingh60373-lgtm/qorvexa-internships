const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const JsBarcode = require('jsbarcode');
const { DOMImplementation, XMLSerializer } = require('@xmldom/xmldom');
const SVGtoPDF = require('svg-to-pdfkit');
const QRCode = require('qrcode');
const env = require('../config/env');
const { uploadsDir } = require('../middleware/upload');

function generateBarcodeSvg(value) {
  const domImpl = new DOMImplementation();
  const doc = domImpl.createDocument('http://www.w3.org/2000/svg', 'svg', null);
  const svgNode = doc.documentElement;
  JsBarcode(svgNode, value, {
    xmlDocument: doc,
    format: 'CODE128',
    displayValue: true,
    fontSize: 11,
    height: 32,
    width: 1.45,
    margin: 4,
    background: '#fffdf7',
    lineColor: '#0f2942',
  });
  return new XMLSerializer().serializeToString(svgNode);
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function drawCornerOrnament(doc, x, y, dx, dy, color) {
  doc
    .moveTo(x, y)
    .lineTo(x + dx * 22, y)
    .moveTo(x, y)
    .lineTo(x, y + dy * 22)
    .lineWidth(2.5)
    .stroke(color);
}

async function generateCertificatePdfBuffer(certificate, settings) {
  const verifyUrl = `${env.frontendUrl.replace(/\/$/, '')}/verify?cert=${encodeURIComponent(
    certificate.certificateNumber
  )}`;
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    width: 110,
    margin: 1,
    color: { dark: '#0f2942', light: '#ffffff' },
  });
  const barcodeSvg = generateBarcodeSvg(certificate.certificateNumber);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 40,
      info: {
        Title: `Certificate - ${certificate.certificateNumber}`,
        Author: 'Qorvexa Internships',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width;
    const H = doc.page.height;
    const NAVY = '#0f2942';
    const ROYAL = '#1e40af';
    const GOLD = '#c59b27';
    const IVORY = '#fffdf7';

    // Soft ivory certificate background
    doc.rect(0, 0, W, H).fill(IVORY);

    // Outer navy frame & inner gold frame
    doc.rect(18, 18, W - 36, H - 36).lineWidth(3.5).stroke(NAVY);
    doc.rect(26, 26, W - 52, H - 52).lineWidth(1.2).stroke(GOLD);

    // Corner gold ornaments
    drawCornerOrnament(doc, 32, 32, 1, 1, GOLD);
    drawCornerOrnament(doc, W - 32, 32, -1, 1, GOLD);
    drawCornerOrnament(doc, 32, H - 32, 1, -1, GOLD);
    drawCornerOrnament(doc, W - 32, H - 32, -1, -1, GOLD);

    // Top-right verification seal badge
    const sealX = W - 92;
    const sealY = 74;
    doc.circle(sealX, sealY, 28).fillAndStroke(NAVY, GOLD);
    doc.circle(sealX, sealY, 23).lineWidth(0.8).stroke(GOLD);
    doc
      .fillColor(GOLD)
      .font('Helvetica-Bold')
      .fontSize(7)
      .text('QORVEXA', sealX - 24, sealY - 10, { width: 48, align: 'center' })
      .fillColor('#ffffff')
      .fontSize(6.5)
      .text('VERIFIED', sealX - 24, sealY + 1, { width: 48, align: 'center' });

    // Brand Header
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(13)
      .text('QORVEXA INTERNSHIPS', 0, 46, { align: 'center', characterSpacing: 2.5 });

    if (settings?.accreditationText && settings.accreditationText.trim()) {
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(8.5)
        .text(settings.accreditationText.trim(), 0, 64, { align: 'center' });
    }

    // Gold decorative rule under header
    doc
      .moveTo(W / 2 - 90, 78)
      .lineTo(W / 2 + 90, 78)
      .lineWidth(1.2)
      .stroke(GOLD);

    // Main Title
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(30)
      .text('Certificate of Completion', 0, 90, { align: 'center' });

    doc
      .fillColor('#64748b')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('PROUDLY PRESENTED TO', 0, 128, { align: 'center', characterSpacing: 1.5 });

    // Student Name
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(26)
      .text(certificate.studentName, 70, 146, { align: 'center', width: W - 140 });

    // Subtle underline under student name
    doc
      .moveTo(W / 2 - 140, 179)
      .lineTo(W / 2 + 140, 179)
      .lineWidth(0.8)
      .stroke('#cbd5e1');

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(11.5)
      .text('for successfully completing the 3-phase virtual project internship in', 0, 188, {
        align: 'center',
      });

    // Internship Title
    doc
      .fillColor(ROYAL)
      .font('Helvetica-Bold')
      .fontSize(18)
      .text(certificate.internshipTitle, 60, 209, { align: 'center', width: W - 120 });

    // Duration & Issue Date
    const periodText = `Duration: ${formatDate(certificate.startDate)} – ${formatDate(
      certificate.completionDate
    )}    •    Issued on: ${formatDate(certificate.issueDate)}`;
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(10)
      .text(periodText, 0, 237, { align: 'center' });

    // 3 Completed Phases Card with Navy Left Accent
    const boxX = 82;
    const boxY = 262;
    const boxW = W - 164;
    const boxH = 98;
    doc.rect(boxX, boxY, boxW, boxH).fillAndStroke('#f8fafc', '#cbd5e1');
    doc.rect(boxX, boxY, 5, boxH).fill(NAVY);

    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('VERIFIED PROJECT MILESTONES COMPLETED', boxX + 18, boxY + 12, {
        characterSpacing: 0.8,
      });

    const phases = Array.isArray(certificate.phasesSnapshot) ? certificate.phasesSnapshot : [];
    phases.slice(0, 3).forEach((phaseTitle, idx) => {
      const rowY = boxY + 32 + idx * 20;
      doc
        .fillColor(GOLD)
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(`Phase ${idx + 1}:`, boxX + 18, rowY);
      doc
        .fillColor('#1e293b')
        .font('Helvetica')
        .fontSize(10)
        .text(phaseTitle, boxX + 68, rowY, {
          width: boxW - 86,
          ellipsis: true,
        });
    });

    // Bottom Section: Left = QR Code, Center = Barcode + Serial, Right = Admin Signature
    const bottomY = 388;

    // QR Code Card (Left)
    doc.rect(62, bottomY - 4, 96, 108).fillAndStroke('#ffffff', '#cbd5e1');
    doc.image(qrBuffer, 67, bottomY + 1, { width: 86, height: 86 });
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('SCAN TO VERIFY', 62, bottomY + 90, { width: 96, align: 'center' });

    // Barcode & Certificate Number (Center)
    const barcodeX = W / 2 - 110;
    SVGtoPDF(doc, barcodeSvg, barcodeX, bottomY + 12, { width: 220, height: 52 });
    doc.roundedRect(barcodeX + 22, bottomY + 72, 176, 20, 4).fillAndStroke(NAVY, NAVY);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(certificate.certificateNumber, barcodeX + 22, bottomY + 77, {
        width: 176,
        align: 'center',
      });

    // Admin Signature (Right)
    const sigX = W - 236;
    if (settings?.signaturePath) {
      const sigFullPath = path.join(uploadsDir, path.basename(settings.signaturePath));
      if (fs.existsSync(sigFullPath)) {
        try {
          doc.image(sigFullPath, sigX + 22, bottomY + 2, { fit: [130, 56], align: 'center' });
        } catch (err) {
          console.warn('Could not embed signature image:', err.message);
        }
      }
    }
    doc
      .moveTo(sigX, bottomY + 66)
      .lineTo(sigX + 174, bottomY + 66)
      .lineWidth(1.2)
      .stroke(NAVY);
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('Authorized Signatory', sigX, bottomY + 72, { width: 174, align: 'center' });
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(8.5)
      .text('Qorvexa Internships', sigX, bottomY + 86, { width: 174, align: 'center' });

    doc.end();
  });
}

module.exports = { generateCertificatePdfBuffer };
