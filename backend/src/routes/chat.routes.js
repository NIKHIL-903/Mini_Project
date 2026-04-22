import { Router } from 'express';
import { verifyJWT } from '../middleware/auth.middleware.js';
import {
    getChatHistory,
    sendChatMessage
} from '../controllers/chatbot.controller.js';

const router = Router();

router.use(verifyJWT);

router.get('/', getChatHistory);
router.post('/', sendChatMessage);

export default router;
