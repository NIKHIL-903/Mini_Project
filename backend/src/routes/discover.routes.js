import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../middleware/auth.middleware.js';
import { discoverUsers } from '../controllers/discover.controller.js';
import { USER_ROLES } from '../models/user.model.js';

const router = Router();

router.use(verifyJWT);
router.use(authorizeRoles(USER_ROLES.RESIDENT));

router.get("/", discoverUsers);

export default router;
