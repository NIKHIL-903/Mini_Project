import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/multer.middleware.js';
import {
    getUserProfile,
    updateUserProfile,
    getUserById,
    checkUserId
} from '../controllers/user.controller.js';
import { USER_ROLES } from '../models/user.model.js';

const router = Router();

// Public route for checking userId
router.get("/check-userid/:userId", checkUserId);

// Apply verifyJWT middleware to all routes below
router.use(verifyJWT);

router.get("/profile", getUserProfile);
router.patch("/profile", authorizeRoles(USER_ROLES.RESIDENT), upload.single("profileImage"), updateUserProfile);
router.get("/:userId", authorizeRoles(USER_ROLES.RESIDENT), getUserById);

export default router;
