import fs from 'fs/promises';
import path from 'path';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { ApiError } from '../utils/ApiError.js';

const SUPPORTED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);

export const extractTextFromFile = async (file) => {
    if (!file?.path) {
        throw new ApiError(400, 'File is required');
    }

    const extension = path.extname(file.originalname || file.path).toLowerCase();

    if (!SUPPORTED_EXTENSIONS.has(extension)) {
        throw new ApiError(400, 'Only PDF, DOCX, and TXT files are supported');
    }

    try {
        if (extension === '.txt') {
            return (await fs.readFile(file.path, 'utf8')).trim();
        }

        if (extension === '.docx') {
            const result = await mammoth.extractRawText({ path: file.path });
            return String(result.value || '').trim();
        }

        const dataBuffer = await fs.readFile(file.path);
        const parser = new PDFParse({ data: dataBuffer });

        try {
            const result = await parser.getText();
            return String(result.text || '').trim();
        } finally {
            await parser.destroy();
        }
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError(400, error?.message || 'Failed to extract text from uploaded file');
    }
};

export const removeTempFile = async (filePath) => {
    if (!filePath) {
        return;
    }

    try {
        await fs.unlink(filePath);
    } catch {
        // Temporary cleanup failures should not mask the main request result.
    }
};
