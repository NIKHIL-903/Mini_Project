import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ApiError } from '../utils/ApiError.js';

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

const allowedDocumentTypes = new Set([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
]);

export const upload = multer({
    storage
});

export const documentUpload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: function (req, file, cb) {
        const extension = path.extname(file.originalname || '').toLowerCase();

        if (
            ['.pdf', '.docx', '.txt'].includes(extension) ||
            allowedDocumentTypes.has(file.mimetype)
        ) {
            cb(null, true);
            return;
        }

        cb(new ApiError(400, 'Only PDF, DOCX, and TXT files are supported'));
    }
});
