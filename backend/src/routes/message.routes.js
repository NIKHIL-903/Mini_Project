import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../middleware/auth.middleware.js';
import { getChatHistory } from '../controllers/message.controller.js';
import { USER_ROLES } from '../models/user.model.js';

const router = Router();

router.use(verifyJWT);
router.use(authorizeRoles(USER_ROLES.RESIDENT));

router.get("/:connectionId", getChatHistory);

export default router;
