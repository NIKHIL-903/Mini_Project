import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import { documentUpload } from '../middleware/multer.middleware.js';
import {
    getChatbotSetupGuide,
    upsertChatbotConfig,
    validateChatbotConfig,
    getChatbotConfig,
    getChatHistory,
    sendChatMessage,
    uploadAndExtractChatbotData,
    saveApprovedChatbotData
} from '../controllers/chatbot.controller.js';

const router = Router();

router.use(verifyJWT);

router.get('/chat', getChatHistory);
router.post('/chat', sendChatMessage);
router.get('/config', getChatbotConfig);

router.get('/setup', authorizeRoles(USER_ROLES.ADMIN), getChatbotSetupGuide);
router.post('/upload', authorizeRoles(USER_ROLES.ADMIN), documentUpload.single('file'), uploadAndExtractChatbotData);
router.post('/save', authorizeRoles(USER_ROLES.ADMIN), saveApprovedChatbotData);
router.post('/validate', authorizeRoles(USER_ROLES.ADMIN), validateChatbotConfig);
router.put('/config', authorizeRoles(USER_ROLES.ADMIN), upsertChatbotConfig);

export default router;
