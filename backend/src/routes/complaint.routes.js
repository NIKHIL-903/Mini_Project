import { Router } from 'express';
import {
    createComplaint,
    getComplaints,
    updateComplaintStatus,
    previewVehicleComplaint,
    confirmVehicleComplaint
} from '../controllers/complaint.controller.js';
import { verifyJWT } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/multer.middleware.js';

const router = Router();

router.use(verifyJWT);

router.post('/vehicle/preview', upload.single('image'), previewVehicleComplaint);
router.post('/vehicle/confirm', confirmVehicleComplaint);
router.post('/', upload.single('image'), createComplaint);
router.get('/', getComplaints);
router.patch('/:id', updateComplaintStatus);

export default router;
