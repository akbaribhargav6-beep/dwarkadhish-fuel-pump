const path = require('path');
const fs = require('fs');
const multer = require('multer');
const env = require('../config/env');

const uploadRoot = path.resolve(__dirname, '../../', env.uploadDir);
for (const sub of ['photos', 'documents', 'logo']) {
  const dir = path.join(uploadRoot, sub);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function storageFor(subdir) {
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(uploadRoot, subdir)),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      cb(null, safeName);
    },
  });
}

const limits = { fileSize: env.maxUploadMb * 1024 * 1024 };

const uploadPhoto = multer({ storage: storageFor('photos'), limits });
const uploadDocument = multer({ storage: storageFor('documents'), limits });
const uploadLogo = multer({ storage: storageFor('logo'), limits });

module.exports = { uploadPhoto, uploadDocument, uploadLogo, uploadRoot };
