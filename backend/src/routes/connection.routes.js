import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../middleware/auth.middleware.js';
import {
    sendConnectionRequest,
    getConnections,
    getConnectionRequests,
    acceptConnection,
    rejectConnection,
    removeConnection
} from '../controllers/connection.controller.js';
import { USER_ROLES } from '../models/user.model.js';

const router = Router();

router.use(verifyJWT);
router.use(authorizeRoles(USER_ROLES.RESIDENT));

router.post("/", sendConnectionRequest);
router.get("/", getConnections);
router.get("/requests", getConnectionRequests);
router.patch("/:userId/accept", acceptConnection);
router.patch("/:userId/reject", rejectConnection);
router.delete("/:userId", removeConnection);

export default router;
