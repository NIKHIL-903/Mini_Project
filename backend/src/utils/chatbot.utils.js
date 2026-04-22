import { ApiError } from './ApiError.js';

const REQUIRED_KEYS = ['faqs', 'rules', 'contacts', 'other_info'];
const MAX_STORED_MESSAGES = 5;

const normalizeText = (value) => String(value || '').trim();

const ensureArray = (value, key) => {
    if (!Array.isArray(value)) {
        throw new ApiError(400, `${key} must be an array`);
    }

    return value;
};

const normalizeStringArray = (items, key) =>
    ensureArray(items, key).map((item, index) => {
        if (item == null) {
            return '';
        }

        if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
            return normalizeText(item);
        }

        if (typeof item === 'object' && !Array.isArray(item)) {
            return Object.entries(item)
                .map(([entryKey, entryValue]) => `${entryKey}: ${normalizeText(entryValue)}`)
                .join(', ')
                .trim();
        }

        throw new ApiError(400, `${key}[${index}] must be a string or object`);
    }).filter(Boolean);

const validateFaqs = (faqs) =>
    ensureArray(faqs, 'faqs').map((faq, index) => {
        if (!faq || typeof faq !== 'object' || Array.isArray(faq)) {
            throw new ApiError(400, `faqs[${index}] must be an object`);
        }

        return {
            question: normalizeText(faq.question),
            answer: normalizeText(faq.answer)
        };
    });

export const parseJsonFromAIResponse = (text) => {
    const cleaned = normalizeText(text)
        .replace(/^```(?:json)?/i, '')
        .replace(/```$/i, '')
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        const jsonStart = cleaned.indexOf('{');
        const jsonEnd = cleaned.lastIndexOf('}');

        if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart) {
            throw new ApiError(502, 'AI response did not contain valid JSON');
        }

        try {
            return JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1));
        } catch {
            throw new ApiError(502, 'AI response did not contain valid JSON');
        }
    }
};

export const parseAndValidateChatbotConfig = (input) => {
    let parsed;

    try {
        parsed = typeof input === 'string' ? JSON.parse(input) : input;
    } catch {
        throw new ApiError(400, 'Invalid JSON format');
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new ApiError(400, 'Chatbot config must be a JSON object');
    }

    if (!('contacts' in parsed) && Array.isArray(parsed.members)) {
        parsed.contacts = parsed.members;
    }

    if (!('other_info' in parsed) && Array.isArray(parsed.complaint_flow)) {
        parsed.other_info = parsed.complaint_flow;
    }

    for (const key of REQUIRED_KEYS) {
        if (!(key in parsed)) {
            throw new ApiError(400, `Missing required key: ${key}`);
        }
    }

    return {
        faqs: validateFaqs(parsed.faqs),
        rules: normalizeStringArray(parsed.rules, 'rules'),
        contacts: normalizeStringArray(parsed.contacts, 'contacts'),
        other_info: normalizeStringArray(parsed.other_info, 'other_info')
    };
};

export const buildExtractionPrompt = (extractedText) => `You are an information extraction system.

STRICT RULES:
- Do NOT assume any information.
- Do NOT add external knowledge.
- Only extract information explicitly present in the provided text.
- If data is missing, keep the relevant fields empty.
- Output ONLY valid JSON.
- Do NOT include markdown, explanations, comments, or extra keys.

Return exactly this JSON shape:
{
  "faqs": [
    { "question": "", "answer": "" }
  ],
  "rules": [],
  "contacts": [],
  "other_info": []
}

Text to extract:
${extractedText}`;

export const buildStrictChatPrompt = ({ approvedData, history, message }) => `You are a strict controlled chatbot.

STRICT RULES:
- Answer ONLY using the approved data provided below.
- Do NOT use external knowledge.
- Do NOT guess or infer missing details.
- If the answer is not explicitly available in the approved data, reply exactly:
This information is not available in the system
- Use the chat history only to understand the current user's follow-up context.

Approved data:
${JSON.stringify(approvedData, null, 2)}

Last chat history:
${JSON.stringify(history, null, 2)}

User message:
${message}`;

export const toClientApprovedData = (chatbot) => {
    if (!chatbot) {
        return null;
    }

    if (chatbot.approvedData) {
        return chatbot.approvedData;
    }

    return {
        faqs: chatbot.faqs || [],
        rules: chatbot.rules || [],
        contacts: chatbot.contacts || [],
        other_info: chatbot.otherInfo || []
    };
};

export const toChatbotResponse = (chatbot) => {
    const approvedData = toClientApprovedData(chatbot);

    if (!chatbot || !approvedData) {
        return null;
    }

    return {
        orgId: chatbot.orgId,
        approvedData,
        faqs: approvedData.faqs || [],
        rules: approvedData.rules || [],
        contacts: approvedData.contacts || [],
        other_info: approvedData.other_info || [],
        complaintFlow: approvedData.other_info || [],
        members: [],
        updatedAt: chatbot.updatedAt
    };
};

export const saveMessagePair = (chat, userText, botText) => {
    chat.messages.push(
        { role: 'user', text: normalizeText(userText) },
        { role: 'bot', text: normalizeText(botText) }
    );

    if (chat.messages.length > MAX_STORED_MESSAGES) {
        chat.messages = chat.messages.slice(-MAX_STORED_MESSAGES);
    }
};
