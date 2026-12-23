const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadsDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = file.fieldname === 'qr' ? 'upi-qr' : file.fieldname === 'signature' ? 'admin-signature' : 'upload';
    cb(null, `${safeBase}-${Date.now()}${ext}`);
  },
});

const uploadImage = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      return cb(new Error('Only PNG, JPG, JPEG, and WEBP images under 2MB are allowed.'));
    }
    return cb(null, true);
  },
});

const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.csv' && file.mimetype !== 'text/csv' && file.mimetype !== 'application/vnd.ms-excel') {
      return cb(new Error('Only .csv files under 2MB are allowed.'));
    }
    return cb(null, true);
  },
});

function isValidImageMagicBytes(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 4) return false;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isWebp =
      bytesRead >= 12 &&
      buf.slice(0, 4).toString('ascii') === 'RIFF' &&
      buf.slice(8, 12).toString('ascii') === 'WEBP';
    return isPng || isJpeg || isWebp;
  } finally {
    fs.closeSync(fd);
  }
}

function verifyImageMagicBytes(req, res, next) {
  if (!req.file) return next();
  try {
    if (!isValidImageMagicBytes(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {
        // ignore cleanup error
      }
      return res.status(400).json({ error: 'Invalid image file signature. Upload a valid PNG, JPG, or WEBP.' });
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { uploadImage, uploadCsv, uploadsDir, verifyImageMagicBytes };
