import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import { documentUpload } from '../middleware/multer.middleware.js';
import {
    saveApprovedChatbotData,
    uploadAndExtractChatbotData
} from '../controllers/chatbot.controller.js';

const router = Router();

router.use(verifyJWT);
router.use(authorizeRoles(USER_ROLES.ADMIN));

router.post('/upload', documentUpload.single('file'), uploadAndExtractChatbotData);
router.post('/save', saveApprovedChatbotData);

export default router;
