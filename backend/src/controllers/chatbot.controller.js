import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Chatbot } from '../models/chatbot.model.js';
import { Chat } from '../models/chat.model.js';
import { generateAIResponse } from '../services/gemini.service.js';
import { extractTextFromFile, removeTempFile } from '../services/fileExtraction.service.js';
import {
    buildExtractionPrompt,
    buildStrictChatPrompt,
    parseAndValidateChatbotConfig,
    parseJsonFromAIResponse,
    saveMessagePair,
    toClientApprovedData,
    toChatbotResponse
} from '../utils/chatbot.utils.js';

const CHATBOT_SETUP_PROMPT = `Upload a PDF, DOCX, or TXT file with community data. The backend will extract text, ask Gemini to return structured JSON, and return it for admin review before saving.`;

const getOrgId = (user) => user?.orgCode;

const requireOrgId = (user) => {
    const orgId = getOrgId(user);

    if (!orgId) {
        throw new ApiError(400, 'Organization context not found for current user');
    }

    return orgId;
};

export const getChatbotSetupGuide = asyncHandler(async (req, res) => {
    const orgId = requireOrgId(req.user);
    const chatbot = await Chatbot.findOne({ orgId }).lean();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                instructions: {
                    title: 'Setup Your Community Chatbot',
                    steps: [
                        'Upload a PDF, DOCX, or TXT file using POST /admin/upload.',
                        'Review and edit the extracted JSON returned by the API.',
                        'Save the approved JSON using POST /admin/save.',
                        'The chatbot will only answer from saved approved data.'
                    ],
                    prompt: CHATBOT_SETUP_PROMPT
                },
                chatbot: toChatbotResponse(chatbot)
            },
            'Chatbot setup guide fetched successfully'
        )
    );
});

export const uploadAndExtractChatbotData = asyncHandler(async (req, res) => {
    if (!req.file) {
        throw new ApiError(400, 'File is required');
    }

    try {
        const extractedText = await extractTextFromFile(req.file);

        if (!extractedText) {
            throw new ApiError(400, 'No text could be extracted from the uploaded file');
        }

        const aiResponse = await generateAIResponse(buildExtractionPrompt(extractedText));
        const extractedJson = parseAndValidateChatbotConfig(parseJsonFromAIResponse(aiResponse));

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    extractedData: extractedJson
                },
                'File extracted successfully. Please review before saving.'
            )
        );
    } finally {
        await removeTempFile(req.file?.path);
    }
});

export const saveApprovedChatbotData = asyncHandler(async (req, res) => {
    const orgId = requireOrgId(req.user);
    const rawJson = req.body?.approvedData ?? req.body?.json ?? req.body;

    if (!rawJson) {
        throw new ApiError(400, 'Approved chatbot JSON is required');
    }

    const approvedData = parseAndValidateChatbotConfig(rawJson);

    const chatbot = await Chatbot.findOneAndUpdate(
        { orgId },
        {
            $set: {
                orgId,
                approvedData,
                faqs: approvedData.faqs,
                rules: approvedData.rules,
                contacts: approvedData.contacts,
                otherInfo: approvedData.other_info,
                updatedBy: req.user._id
            }
        },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
            runValidators: true
        }
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            toChatbotResponse(chatbot),
            'Approved chatbot data saved successfully'
        )
    );
});

export const upsertChatbotConfig = saveApprovedChatbotData;

export const validateChatbotConfig = asyncHandler(async (req, res) => {
    const rawJson = req.body?.approvedData ?? req.body?.json ?? req.body;
    if (!rawJson) {
        throw new ApiError(400, 'Chatbot JSON is required');
    }

    const validatedConfig = parseAndValidateChatbotConfig(rawJson);

    return res.status(200).json(
        new ApiResponse(200, validatedConfig, 'Chatbot JSON is valid')
    );
});

export const getChatbotConfig = asyncHandler(async (req, res) => {
    const orgId = requireOrgId(req.user);
    const chatbot = await Chatbot.findOne({ orgId }).lean();

    if (!chatbot) {
        throw new ApiError(404, 'Chatbot has not been configured for this community yet');
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            toChatbotResponse(chatbot),
            'Chatbot config fetched successfully'
        )
    );
});

export const getChatHistory = asyncHandler(async (req, res) => {
    const orgId = requireOrgId(req.user);
    const chat = await Chat.findOne({ orgId, userId: req.user._id }).lean();

    return res.status(200).json(
        new ApiResponse(200, { messages: chat?.messages || [] }, 'Chat history fetched successfully')
    );
});

export const sendChatMessage = asyncHandler(async (req, res) => {
    const orgId = requireOrgId(req.user);
    const message = String(req.body?.message || '').trim();

    if (!message) {
        throw new ApiError(400, 'Message is required');
    }

    const chatbot = await Chatbot.findOne({ orgId }).lean();
    if (!chatbot) {
        throw new ApiError(404, 'Community chatbot has not been configured yet');
    }

    const approvedData = toClientApprovedData(chatbot);
    const chat = await Chat.findOneAndUpdate(
        { orgId, userId: req.user._id },
        {
            $setOnInsert: {
                orgId,
                userId: req.user._id
            }
        },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true
        }
    );

    const history = chat.messages.slice(-5).map((chatMessage) => ({
        role: chatMessage.role,
        text: chatMessage.text
    }));

    const reply = await generateAIResponse(
        buildStrictChatPrompt({
            approvedData,
            history,
            message
        })
    );

    saveMessagePair(chat, message, reply);
    await chat.save();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                reply,
                messages: chat.messages
            },
            'Chatbot response generated successfully'
        )
    );
});
