import { GoogleGenerativeAI } from '@google/generative-ai';
import { ApiError } from '../utils/ApiError.js';

let modelInstance;

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const RETIRED_MODEL_ALIASES = {
    'gemini-1.5-flash': DEFAULT_GEMINI_MODEL
};

const getConfiguredModelName = () => {
    const configuredModel = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();

    return RETIRED_MODEL_ALIASES[configuredModel] || configuredModel;
};

const getGeminiModel = () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new ApiError(500, 'GEMINI_API_KEY is not configured');
    }

    if (!modelInstance) {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        modelInstance = genAI.getGenerativeModel({
            model: getConfiguredModelName()
        });
    }

    return modelInstance;
};

export const generateAIResponse = async (prompt) => {
    if (!prompt || typeof prompt !== 'string') {
        throw new ApiError(400, 'Prompt is required');
    }

    try {
        const result = await getGeminiModel().generateContent(prompt);
        const text = result.response.text();

        if (!text) {
            throw new ApiError(502, 'Gemini returned an empty response');
        }

        return text.trim();
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError(502, error?.message || 'Failed to generate Gemini response');
    }
};
