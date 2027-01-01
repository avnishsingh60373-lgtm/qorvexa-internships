const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const JsBarcode = require('jsbarcode');
const { DOMImplementation, XMLSerializer } = require('@xmldom/xmldom');
const SVGtoPDF = require('svg-to-pdfkit');
const QRCode = require('qrcode');
const env = require('../config/env');
const { uploadsDir } = require('../middleware/upload');

const PERMANENT_SIG_PATH = path.resolve(__dirname, '../../assets/admin-signature-scanned.png');

function resolveSignatoryName(raw) {
  const name = String(raw || '').trim();
  if (!name || /^as\s*\.?\s*rathore$/i.test(name)) return '';
  return name;
}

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
  let qrBuffer = null;
  try {
    qrBuffer = await QRCode.toBuffer(verifyUrl, {
      width: 110,
      margin: 1,
      color: { dark: '#0f2942', light: '#ffffff' },
    });
  } catch (err) {
    console.warn('Could not generate QR code:', err.message);
  }
  let barcodeSvg = '';
  try {
    barcodeSvg = generateBarcodeSvg(certificate.certificateNumber);
  } catch (err) {
    console.warn('Could not generate barcode SVG:', err.message);
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 40,
      info: {
        Title: `Certificate - ${certificate.certificateNumber}`,
        Author: 'Qorvexa',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width;
    const H = doc.page.height;
    const theme = settings?.certificateTheme || 'navy';
    const NAVY = theme === 'teal' ? '#0e7490' : theme === 'gold' ? '#1e293b' : '#0f2942';
    const ROYAL = theme === 'teal' ? '#0891b2' : theme === 'gold' ? '#92400e' : '#1e40af';
    const GOLD = theme === 'teal' ? '#06b6d4' : theme === 'gold' ? '#b45309' : '#c59b27';
    const IVORY = theme === 'teal' ? '#f4fbfd' : theme === 'gold' ? '#fffbeb' : '#fffdf7';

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

    // Brand Header with Q Logo
    const logoSize = 24;
    const brandStartX = W / 2 - 68;
    doc.roundedRect(brandStartX, 40, logoSize, logoSize, 5).fill('#0891b2');
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('Q', brandStartX, 45, { width: logoSize, align: 'center' });
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(15)
      .text('QORVEXA', brandStartX + logoSize + 10, 45, { characterSpacing: 3 });

    if (settings?.accreditationText && settings.accreditationText.trim()) {
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(8.5)
        .text(settings.accreditationText.trim(), 0, 68, { align: 'center' });
    }

    // Gold decorative rule under header
    doc
      .moveTo(W / 2 - 90, 82)
      .lineTo(W / 2 + 90, 82)
      .lineWidth(1.2)
      .stroke(GOLD);

    // Main Title (Classic Serif)
    doc
      .fillColor(NAVY)
      .font('Times-Bold')
      .fontSize(36)
      .text('Certificate of Completion', 0, 100, { align: 'center' });

    doc
      .fillColor('#64748b')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('PROUDLY PRESENTED TO', 0, 152, { align: 'center', characterSpacing: 2 });

    // Student Name (Serif Bold Italic)
    doc
      .fillColor('#0f172a')
      .font('Times-BoldItalic')
      .fontSize(32)
      .text(certificate.studentName, 70, 173, { align: 'center', width: W - 140 });

    // Subtle underline under student name
    doc
      .moveTo(W / 2 - 150, 214)
      .lineTo(W / 2 + 150, 214)
      .lineWidth(0.9)
      .stroke('#cbd5e1');

    doc
      .fillColor('#475569')
      .font('Times-Italic')
      .fontSize(13.5)
      .text('for successfully completing the virtual project internship in', 0, 226, {
        align: 'center',
      });

    // Internship Title
    doc
      .fillColor(ROYAL)
      .font('Helvetica-Bold')
      .fontSize(20)
      .text(certificate.internshipTitle, 60, 252, { align: 'center', width: W - 120 });

    // Duration & Issue Date (no starting date)
    const durationLabel = certificate.duration || '4 Weeks';
    const periodText = `Duration: ${durationLabel}    •    Issued on: ${formatDate(certificate.issueDate)}`;
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(10.5)
      .text(periodText, 0, 286, { align: 'center' });

    // Bottom Section: Left = QR Code, Center = Barcode + Serial, Right = Admin Signature
    const bottomY = 368;

    // QR Code Card (Left)
    doc.rect(62, bottomY - 4, 96, 108).fillAndStroke('#ffffff', '#cbd5e1');
    if (qrBuffer) {
      doc.image(qrBuffer, 67, bottomY + 1, { width: 86, height: 86 });
    } else {
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(8)
        .text(certificate.certificateNumber, 67, bottomY + 38, { width: 86, align: 'center' });
    }
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('SCAN TO VERIFY', 62, bottomY + 90, { width: 96, align: 'center' });

    // Barcode & Certificate Number (Center)
    const barcodeX = W / 2 - 110;
    if (barcodeSvg) {
      try {
        SVGtoPDF(doc, barcodeSvg, barcodeX, bottomY + 12, { width: 220, height: 52 });
      } catch (err) {
        console.warn('Could not embed barcode SVG:', err.message);
      }
    }
    doc.roundedRect(barcodeX + 22, bottomY + 72, 176, 20, 4).fillAndStroke(NAVY, NAVY);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(certificate.certificateNumber, barcodeX + 22, bottomY + 77, {
        width: 176,
        align: 'center',
      });

    // Admin Signature (Right) — uploaded file overrides permanent default (editable anytime in Admin Settings)
    const sigX = W - 236;
    const certSigCandidates = [
      settings?.signaturePath ? path.join(uploadsDir, path.basename(settings.signaturePath)) : '',
      path.join(uploadsDir, 'admin-signature-scanned.png'),
      PERMANENT_SIG_PATH,
    ].filter(Boolean);
    const certSigFullPath = certSigCandidates.find((p) => fs.existsSync(p));
    if (certSigFullPath) {
      try {
        doc.image(certSigFullPath, sigX + 18, bottomY - 4, { fit: [138, 66], align: 'center', valign: 'bottom' });
      } catch (err) {
        console.warn('Could not embed signature image:', err.message);
      }
    }
    doc
      .moveTo(sigX, bottomY + 66)
      .lineTo(sigX + 174, bottomY + 66)
      .lineWidth(1.2)
      .stroke(NAVY);
    const cleanCertSignatory = resolveSignatoryName(settings?.signatoryName);
    if (cleanCertSignatory) {
      doc
        .fillColor(NAVY)
        .font('Times-Bold')
        .fontSize(11.5)
        .text(cleanCertSignatory, sigX, bottomY + 71, { width: 174, align: 'center' });
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(8)
        .text(settings?.signatoryTitle || 'Authorized Signatory', sigX - 12, bottomY + 86, {
          width: 198,
          align: 'center',
        });
    } else {
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(8.8)
        .text(settings?.signatoryTitle || 'Authorized Signatory', sigX - 12, bottomY + 72, {
          width: 198,
          align: 'center',
        });
    }

    doc.end();
  });
}

async function generateOfferLetterPdfBuffer({
  studentName,
  studentEmail,
  college,
  internshipTitle,
  category,
  duration,
  enrolledAt,
  offerRefId,
  contactEmail,
  signaturePath,
  signatoryName,
  signatoryTitle,
}) {
  const refId = offerRefId || `QRX-OFFER-${new Date().getFullYear()}`;
  const verifyTarget = `${env.frontendUrl.replace(/\/$/, '')}/internships`;
  let qrBuf = null;
  try {
    qrBuf = await QRCode.toBuffer(verifyTarget, {
      width: 90,
      margin: 1,
      color: { dark: '#0a1526', light: '#ffffff' },
    });
  } catch (err) {
    console.warn('Could not generate offer letter QR:', err.message);
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `Offer Letter - ${studentName} - ${internshipTitle}`,
        Author: 'Qorvexa Internships',
      },
    });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const NAVY = '#0a1526';
    const NAVY_MID = '#132944';
    const CORAL = '#f05a40';
    const ROSE = '#e11d48';
    const CYAN = '#06b6d4';
    const GOLD = '#d4a017';
    const SLATE = '#334155';
    const W = doc.page.width;
    const H = doc.page.height;

    // Soft executive background & crisp frame
    doc.rect(0, 0, W, H).fill('#fcfdff');
    doc.rect(16, 16, W - 32, H - 32).lineWidth(1.4).stroke('#cbd5e1');

    // Midnight-Navy Hero Header Band
    doc.rect(16, 16, W - 32, 114).fill(NAVY);
    // Decorative angled accent overlay inside header
    doc.save();
    doc.polygon([W - 210, 16], [W - 16, 16], [W - 16, 130], [W - 150, 130]).fill(NAVY_MID);
    doc.restore();
    // Coral -> Rose -> Cyan accent bar below header
    doc.rect(16, 130, (W - 32) * 0.48, 5).fill(CORAL);
    doc.rect(16 + (W - 32) * 0.48, 130, (W - 32) * 0.27, 5).fill(ROSE);
    doc.rect(16 + (W - 32) * 0.75, 130, (W - 32) * 0.25, 5).fill(CYAN);

    // Geometric Q Brand Logo
    doc.roundedRect(44, 42, 44, 44, 10).fill(CORAL);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(24)
      .text('Q', 44, 52, { width: 44, align: 'center' });

    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(20)
      .text('QORVEXA INTERNSHIPS', 100, 44, { characterSpacing: 1.5 });
    doc
      .fillColor('#cbd5e1')
      .font('Helvetica')
      .fontSize(9.5)
      .text('Project-Based Virtual Engineering & Career Program', 100, 70);
    doc
      .fillColor('#fb923c')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('BUILD REAL PROJECTS  •  EARN VERIFIED CREDENTIALS', 100, 88, { characterSpacing: 0.8 });

    // Official Top-Right Seal Badge
    const sealX = W - 76;
    const sealY = 72;
    doc.circle(sealX, sealY, 31).fillAndStroke('#10233d', GOLD);
    doc.circle(sealX, sealY, 26).lineWidth(0.9).stroke(GOLD);
    doc
      .fillColor(GOLD)
      .font('Helvetica-Bold')
      .fontSize(6.5)
      .text('OFFICIAL', sealX - 24, sealY - 12, { width: 48, align: 'center' });
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('OFFER', sealX - 24, sealY - 3, { width: 48, align: 'center' });
    doc
      .fillColor('#94a3b8')
      .font('Helvetica')
      .fontSize(6.2)
      .text(String(new Date(enrolledAt || Date.now()).getFullYear()), sealX - 24, sealY + 9, { width: 48, align: 'center' });

    // Ref ID & Date Meta Strip
    const metaY = 152;
    doc.roundedRect(44, metaY, W - 88, 28, 6).fillAndStroke('#f1f5f9', '#e2e8f0');
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(`REF NO: ${refId}`, 56, metaY + 10);
    doc
      .fillColor('#059669')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('STATUS: OFFER CONFIRMED', 0, metaY + 10, { align: 'center' });
    doc
      .fillColor(SLATE)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(`ISSUED: ${formatDate(enrolledAt || new Date())}`, W - 204, metaY + 10, {
        width: 148,
        align: 'right',
      });

    // Editorial Heading
    doc
      .fillColor(CORAL)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('LETTER OF ENGAGEMENT', 44, 198, { characterSpacing: 2 });
    doc
      .fillColor(NAVY)
      .font('Times-Bold')
      .fontSize(26)
      .text('Internship Offer Letter', 44, 212);
    doc.rect(44, 244, 68, 3).fill(CORAL);

    // Greeting & Opening Body
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(`Dear ${studentName},`, 44, 260);
    doc
      .fillColor('#1e293b')
      .font('Helvetica')
      .fontSize(10.2)
      .text(
        `Congratulations! We are thrilled to formally welcome you to Qorvexa Internships as a Virtual Project Intern in the "${internshipTitle}" (${category}) track. Your curiosity and commitment to practical engineering stand out, and we are excited to see what you build over the coming weeks.`,
        44,
        280,
        { width: W - 88, lineGap: 4 }
      );

    // Sleek Two-Column Details Card with Coral Accent Bar
    const cardY = 336;
    const cardH = 114;
    doc.roundedRect(44, cardY, W - 88, cardH, 10).fillAndStroke('#ffffff', '#cbd5e1');
    doc.roundedRect(44, cardY, 6, cardH, 3).fill(CORAL);

    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(8.5).text('INTERNSHIP ASSIGNMENT DETAILS', 64, cardY + 13, {
      characterSpacing: 1.1,
    });
    doc.moveTo(64, cardY + 27).lineTo(W - 60, cardY + 27).lineWidth(0.7).stroke('#e2e8f0');

    const col1X = 64;
    const col2X = W / 2 + 12;

    const pairsLeft = [
      ['Intern Name', studentName],
      ['Email Address', studentEmail],
      ['University / College', college || '—'],
    ];
    const pairsRight = [
      ['Internship Track', internshipTitle],
      ['Domain Category', category],
      ['Duration & Mode', `${duration || '4 Weeks'} • Virtual (Self-Paced)`],
    ];

    pairsLeft.forEach(([lbl, val], i) => {
      const y = cardY + 37 + i * 24;
      doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(7.5).text(lbl.toUpperCase(), col1X, y);
      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.2).text(String(val), col1X, y + 9, {
        width: W / 2 - 72,
        ellipsis: true,
      });
    });

    pairsRight.forEach(([lbl, val], i) => {
      const y = cardY + 37 + i * 24;
      doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(7.5).text(lbl.toUpperCase(), col2X, y);
      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.2).text(String(val), col2X, y + 9, {
        width: W / 2 - 76,
        ellipsis: true,
      });
    });

    // Creative 3-Phase Roadmap Strip
    const roadY = 472;
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('YOUR 3-PHASE PROJECT ROADMAP', 44, roadY, { characterSpacing: 1.2 });

    const phases = [
      { num: '01', title: 'Foundation & Setup', sub: 'Architecture, repo & README', color: CORAL },
      { num: '02', title: 'Core Build & Logic', sub: 'Working features & validation', color: CYAN },
      { num: '03', title: 'Test & Release', sub: 'Final polish & QR Certificate', color: '#059669' },
    ];
    const gap = 12;
    const boxW = (W - 88 - gap * 2) / 3;
    phases.forEach((p, idx) => {
      const bx = 44 + idx * (boxW + gap);
      const by = roadY + 18;
      doc.roundedRect(bx, by, boxW, 64, 8).fillAndStroke('#f8fafc', '#cbd5e1');
      doc.rect(bx, by, boxW, 4).fill(p.color);
      doc.roundedRect(bx + 12, by + 15, 24, 24, 6).fill(p.color);
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10).text(p.num, bx + 12, by + 22, {
        width: 24,
        align: 'center',
      });
      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.5).text(p.title, bx + 44, by + 17, {
        width: boxW - 52,
      });
      doc.fillColor('#475569').font('Helvetica').fontSize(7.8).text(p.sub, bx + 44, by + 32, {
        width: boxW - 52,
      });
    });

    // Closing Program Terms
    doc
      .fillColor(SLATE)
      .font('Helvetica')
      .fontSize(9.5)
      .text(
        'Watch the provided Hindi or English tutorial resources in your Qorvexa workspace, submit your public GitHub repositories for each milestone, and unlock your publicly verifiable QR & barcode Certificate of Completion upon passing all 3 phases. We wish you a rewarding learning journey!',
        44,
        572,
        { width: W - 88, lineGap: 3.5 }
      );

    // Bottom Signature & QR Row
    const sigY = 656;

    // Signature Block (Left) — uploaded file overrides permanent default
    const offerSigCandidates = [
      signaturePath ? path.join(uploadsDir, path.basename(signaturePath)) : '',
      path.join(uploadsDir, 'admin-signature-scanned.png'),
      PERMANENT_SIG_PATH,
    ].filter(Boolean);
    const offerSigFull = offerSigCandidates.find((p) => fs.existsSync(p));
    if (offerSigFull) {
      try {
        doc.image(offerSigFull, 48, sigY - 16, { fit: [160, 58], align: 'left', valign: 'bottom' });
      } catch (err) {
        console.warn('Could not embed signature in offer letter:', err.message);
      }
    }
    doc.moveTo(44, sigY + 46).lineTo(234, sigY + 46).lineWidth(1.2).stroke(NAVY);
    const cleanOfferSignatory = resolveSignatoryName(signatoryName);
    if (cleanOfferSignatory) {
      doc
        .fillColor(NAVY)
        .font('Times-Bold')
        .fontSize(12)
        .text(cleanOfferSignatory, 44, sigY + 52);
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(8.5)
        .text(signatoryTitle || 'Authorized Signatory', 44, sigY + 67);
      doc
        .fillColor('#64748b')
        .font('Helvetica')
        .fontSize(7.5)
        .text('Qorvexa Internships', 44, sigY + 79);
    } else {
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(signatoryTitle || 'Authorized Signatory', 44, sigY + 53);
      doc
        .fillColor('#64748b')
        .font('Helvetica')
        .fontSize(8)
        .text('Qorvexa Internships', 44, sigY + 67);
    }

    // QR Code Verification Box (Right)
    const qrBoxX = W - 122;
    doc.roundedRect(qrBoxX, sigY - 6, 78, 92, 8).fillAndStroke('#ffffff', '#cbd5e1');
    if (qrBuf) {
      doc.image(qrBuf, qrBoxX + 7, sigY + 1, { width: 64, height: 64 });
    }
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(6.8)
      .text('QORVEXA PORTAL', qrBoxX, sigY + 70, { width: 78, align: 'center' });

    // Executive Bottom Footer Bar
    doc.rect(16, H - 52, W - 32, 36).fill(NAVY);
    doc
      .fillColor('#cbd5e1')
      .font('Helvetica')
      .fontSize(7.8)
      .text(
        `Qorvexa Internships  •  Official Digital Offer Letter (${refId})  •  ${contactEmail || env.defaultContactEmail}`,
        16,
        H - 38,
        { width: W - 32, align: 'center', lineBreak: false }
      );

    doc.end();
  });
}

async function generateReceiptPdfBuffer({
  receiptId,
  studentName,
  studentEmail,
  internshipTitle,
  amount,
  gateway,
  referenceId,
  paidAt,
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.rect(0, 0, doc.page.width, 96).fill('#0e2a33');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text('QORVEXA', 50, 30);
    doc.fillColor('#a5f3fc').font('Helvetica').fontSize(10).text('Official Certification Payment Receipt', 50, 58);

    doc.fillColor('#0e2a33').font('Helvetica-Bold').fontSize(14).text('Payment Receipt', 50, 125);
    doc.fillColor('#475569').font('Helvetica').fontSize(10).text(`Receipt ID: ${receiptId}`, 50, 146);
    doc.text(`Date: ${new Date(paidAt || Date.now()).toLocaleDateString('en-IN')}`, 50, 162);

    let y = 200;
    const rows = [
      ['Student Name', studentName],
      ['Student Email', studentEmail],
      ['Internship Track', internshipTitle],
      ['Payment Gateway', gateway || 'Online'],
      ['Transaction / Reference ID', referenceId || '-'],
      ['Amount Paid', `INR ${amount}`],
      ['Status', 'Verified & Paid'],
    ];

    rows.forEach(([label, val]) => {
      doc.rect(50, y, doc.page.width - 100, 32).stroke('#cbd5e1');
      doc.fillColor('#475569').font('Helvetica-Bold').fontSize(10).text(label, 62, y + 10);
      doc.fillColor('#0f172a').font('Helvetica').fontSize(10).text(String(val), 240, y + 10);
      y += 32;
    });

    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(9)
      .text('This is a system-generated receipt from Qorvexa Internships.', 50, y + 36);

    doc.end();
  });
}

module.exports = { generateCertificatePdfBuffer, generateOfferLetterPdfBuffer, generateReceiptPdfBuffer };
