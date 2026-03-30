import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { ApiError } from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../..');
const classifierScript = path.join(projectRoot, 'models', 'main.py');

const parseClassifierOutput = (stdout) => {
    const trimmed = stdout.trim();
    if (!trimmed) {
        throw new ApiError(500, 'Complaint classifier returned an empty response');
    }

    try {
        return JSON.parse(trimmed);
    } catch (error) {
        throw new ApiError(500, `Complaint classifier returned invalid JSON: ${trimmed}`);
    }
};

export const classifyComplaint = (description) =>
    new Promise((resolve, reject) => {
        const pythonCommand = process.env.PYTHON_BIN || 'python';
        const child = spawn(pythonCommand, [classifierScript, description], {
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
            reject(new ApiError(500, `Failed to start complaint classifier: ${error.message}`));
        });

        child.on('close', (code) => {
            if (code !== 0) {
                reject(new ApiError(500, `Complaint classifier failed: ${stderr.trim() || `exit code ${code}`}`));
                return;
            }

            try {
                resolve(parseClassifierOutput(stdout));
            } catch (error) {
                reject(error);
            }
        });
    });
