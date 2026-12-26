const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
    cb(null, `${Date.now()}_${crypto.randomBytes(8).toString('hex')}${ext}`);
  },
});

const documentFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Only JPG, PNG, WEBP images or PDF files are allowed'));
};

// Portfolio media: photos, video (intro video) — larger limit than documents.
const mediaFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Only JPG, PNG, WEBP images or MP4/MOV/WEBM videos are allowed'));
};

// Audio answers: m4a/mp3/wav/aac from expo-audio recordings.
const audioFilter = (_req, file, cb) => {
  const allowed = ['audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/mpeg', 'audio/wav', 'audio/aac', 'audio/webm', 'audio/3gpp'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Only audio files (M4A, MP3, WAV, AAC) are allowed'));
};

// Training materials: pdf docs, images, video lessons, audio lessons.
const trainingFilter = (_req, file, cb) => {
  const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/aac', 'audio/x-m4a'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Only PDF, images, video or audio files are allowed'));
};
const uploadTraining = multer({ storage, fileFilter: trainingFilter, limits: { fileSize: 100 * 1024 * 1024 } });

const upload = multer({ storage, fileFilter: documentFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadMedia = multer({ storage, fileFilter: mediaFilter, limits: { fileSize: 50 * 1024 * 1024 } });
const uploadAudio = multer({ storage, fileFilter: audioFilter, limits: { fileSize: 15 * 1024 * 1024 } });

module.exports = { upload, uploadMedia, uploadAudio, uploadTraining };
