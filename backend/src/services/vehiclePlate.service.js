import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { ApiError } from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../..');
const detectorScript = path.join(projectRoot, 'models', 'plate_detection.py');

const parseOutput = (stdout) => {
    const trimmed = stdout.trim();

    if (!trimmed) {
        throw new ApiError(500, 'Vehicle plate extractor returned an empty response');
    }

    try {
        return JSON.parse(trimmed);
    } catch {
        throw new ApiError(500, `Vehicle plate extractor returned invalid JSON: ${trimmed}`);
    }
};

export const extractVehiclePlate = (imagePath) =>
    new Promise((resolve, reject) => {
        const pythonCommand = process.env.PYTHON_BIN || 'python';
        const child = spawn(pythonCommand, [detectorScript, imagePath], {
            cwd: projectRoot
        });

        let stdout = '';
        let stderr = '';

        child.stdout.on('data', (chunk) => {
            stdout += chunk.toString();
        });

        child.stderr.on('data', (chunk) => {
            stderr += chunk.toString();
        });

        child.on('error', (error) => {
            reject(new ApiError(500, `Failed to start vehicle plate extractor: ${error.message}`));
        });

        child.on('close', (code) => {
            if (code !== 0) {
                reject(new ApiError(500, `Vehicle plate extractor failed: ${stderr.trim() || `exit code ${code}`}`));
                return;
            }

            try {
                resolve(parseOutput(stdout));
            } catch (error) {
                reject(error);
            }
        });
    });
