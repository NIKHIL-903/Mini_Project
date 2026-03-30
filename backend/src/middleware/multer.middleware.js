import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tempUploadDir = path.resolve(__dirname, '../../public/temp');

fs.mkdirSync(tempUploadDir, { recursive: true });

const sanitizeBaseName = (fileName = 'upload') =>
    path
        .parse(fileName)
        .name
        .replace(/[^a-zA-Z0-9-_]/g, '_')
        .slice(0, 60) || 'upload';

/**
 * Handles file uploads and stores them temporarily on local disk before sending to Cloudinary
 */
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, tempUploadDir);
    },
    filename: function (req, file, cb) {
        const extension = path.extname(file.originalname || '').toLowerCase() || '.bin';
        const safeBaseName = sanitizeBaseName(file.originalname);
        cb(null, `${Date.now()}-${safeBaseName}${extension}`);
    }
});

export const upload = multer({ 
    storage, 
});
