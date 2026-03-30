import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { uploadOnCloudinary } from '../utils/cloudinary.js';
import { Complaint } from '../models/complaint.model.js';
import { USER_ROLES } from '../models/user.model.js';
import { Vehicle } from '../models/vehicle.model.js';
import { classifyComplaint } from '../services/complaintClassifier.service.js';
import { getAssignedRoleForCategory } from '../utils/role.utils.js';
import { extractVehiclePlate } from '../services/vehiclePlate.service.js';
import { generateVehiclePreviewToken, verifyVehiclePreviewToken } from '../utils/token.utils.js';
import fs from 'fs';

const normalizePlateNumber = (plateNumber = '') => plateNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
const safeDeleteFile = (filePath) => {
    if (!filePath) {
        return;
    }

    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error(`Failed to delete temp file ${filePath}`, error);
    }
};

const sortComplaints = (complaints) => {
    const priorityWeight = { High: 0, Low: 1 };
    const statusWeight = { pending: 0, completed: 1 };

    return complaints.sort((first, second) => {
        const statusDiff = statusWeight[first.status] - statusWeight[second.status];
        if (statusDiff !== 0) {
            return statusDiff;
        }

        const priorityDiff = priorityWeight[first.priority] - priorityWeight[second.priority];
        if (priorityDiff !== 0) {
            return priorityDiff;
        }

        return new Date(second.createdAt) - new Date(first.createdAt);
    });
};

export const createComplaint = asyncHandler(async (req, res) => {
    if (req.user.role !== USER_ROLES.RESIDENT) {
        throw new ApiError(403, 'Only residents can submit complaints');
    }

    const { description } = req.body;

    if (!description?.trim()) {
        throw new ApiError(400, 'Complaint description is required');
    }

    const imageLocalPath = req.file?.path;
    let imageUrl = '';

    if (imageLocalPath) {
        const uploadedImage = await uploadOnCloudinary(imageLocalPath);
        if (!uploadedImage?.url) {
            throw new ApiError(500, 'Failed to upload complaint image');
        }
        imageUrl = uploadedImage.url;
    }

    const prediction = await classifyComplaint(description.trim());
    const category = prediction?.category;
    const priority = prediction?.priority;

    if (!category || !priority) {
        throw new ApiError(500, 'Complaint classifier did not return category and priority');
    }

    const complaint = await Complaint.create({
        description: description.trim(),
        image_url: imageUrl,
        complaint_type: 'general',
        category,
        priority,
        assigned_role: getAssignedRoleForCategory(category),
        status: 'pending',
        sender_id: req.user._id,
        resident_details: {
            residentId: req.user._id,
            name: req.user.name,
            flat: req.user.doorNo,
            floor: req.user.floor,
            block: req.user.block,
            email: req.user.email
        }
    });

    return res.status(201).json(
        new ApiResponse(201, complaint, 'Complaint created successfully')
    );
});

export const previewVehicleComplaint = asyncHandler(async (req, res) => {
    if (req.user.role !== USER_ROLES.RESIDENT) {
        throw new ApiError(403, 'Only residents can submit vehicle complaints');
    }

    const { description } = req.body;
    if (!description?.trim()) {
        throw new ApiError(400, 'Complaint description is required');
    }

    const imageLocalPath = req.file?.path;
    if (!imageLocalPath) {
        throw new ApiError(400, 'Vehicle image is required');
    }

    let extractedPlate;

    try {
        const extractionResult = await extractVehiclePlate(imageLocalPath);
        extractedPlate = extractionResult?.plate_number;
    } catch (error) {
        safeDeleteFile(imageLocalPath);
        throw error;
    }

    if (!extractedPlate) {
        safeDeleteFile(imageLocalPath);
        throw new ApiError(400, 'Unable to detect number plate. Please upload a clearer image.');
    }

    const uploadedImage = await uploadOnCloudinary(imageLocalPath);
    if (!uploadedImage?.url) {
        throw new ApiError(500, 'Failed to upload vehicle complaint image');
    }

    const normalizedPlate = normalizePlateNumber(extractedPlate);
    const prediction = await classifyComplaint(description.trim());
    const priority = prediction?.priority || 'Low';

    const vehicle = await Vehicle.findOne({
        $or: [
            { vehicleNumberNormalized: normalizedPlate },
            { plate_number_normalized: normalizedPlate }
        ]
    }).lean();

    const ownerDetails = vehicle
        ? {
            owner_id: vehicle.ownerId || vehicle.personId || null,
            owner_name: vehicle.ownerName || 'Unknown',
            flat: vehicle.flat || 'N/A',
            block: vehicle.block || 'N/A'
        }
        : {
            owner_id: null,
            owner_name: 'Unknown',
            flat: 'N/A',
            block: 'N/A'
        };

    if (vehicle && (ownerDetails.flat === 'N/A' || ownerDetails.block === 'N/A')) {
        const { User } = await import('../models/user.model.js');
        const ownerUser = await User.findById(ownerDetails.owner_id).select('name doorNo block');
        if (ownerUser) {
            ownerDetails.owner_name = ownerUser.name || ownerDetails.owner_name;
            ownerDetails.flat = ownerUser.doorNo || ownerDetails.flat;
            ownerDetails.block = ownerUser.block || ownerDetails.block;
        }
    }

    const previewToken = generateVehiclePreviewToken({
        resident_id: String(req.user._id),
        description: description.trim(),
        image_url: uploadedImage.url,
        plate_number: extractedPlate,
        priority,
        owner_id: ownerDetails.owner_id ? String(ownerDetails.owner_id) : null,
        owner_details: {
            name: ownerDetails.owner_name,
            flat: ownerDetails.flat,
            block: ownerDetails.block
        }
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                preview_token: previewToken,
                image_url: uploadedImage.url,
                plate_number: extractedPlate,
                owner_name: ownerDetails.owner_name,
                flat: ownerDetails.flat,
                block: ownerDetails.block,
                owner_found: Boolean(ownerDetails.owner_id),
                priority,
                warning: ownerDetails.owner_id ? '' : 'Vehicle not registered'
            },
            'Vehicle complaint preview generated successfully'
        )
    );
});

export const confirmVehicleComplaint = asyncHandler(async (req, res) => {
    if (req.user.role !== USER_ROLES.RESIDENT) {
        throw new ApiError(403, 'Only residents can submit vehicle complaints');
    }

    const { preview_token: previewToken } = req.body;
    if (!previewToken) {
        throw new ApiError(400, 'Vehicle complaint preview token is required');
    }

    let payload;
    try {
        payload = verifyVehiclePreviewToken(previewToken);
    } catch (error) {
        throw new ApiError(400, 'Vehicle complaint preview has expired or is invalid');
    }

    if (payload.resident_id !== String(req.user._id)) {
        throw new ApiError(403, 'This preview does not belong to the current resident');
    }

    const complaint = await Complaint.create({
        complaint_type: 'vehicle',
        description: payload.description,
        image_url: payload.image_url,
        plate_number: payload.plate_number,
        sender_id: req.user._id,
        owner_id: payload.owner_id || null,
        owner_details: payload.owner_details,
        category: 'parking',
        priority: payload.priority || 'Low',
        assigned_role: USER_ROLES.SECURITY,
        status: 'pending',
        resident_details: {
            residentId: req.user._id,
            name: req.user.name,
            flat: req.user.doorNo,
            floor: req.user.floor,
            block: req.user.block,
            email: req.user.email
        }
    });

    return res.status(201).json(
        new ApiResponse(201, complaint, 'Vehicle complaint created successfully')
    );
});

export const getComplaints = asyncHandler(async (req, res) => {
    const query =
        req.user.role === USER_ROLES.RESIDENT
            ? { 'resident_details.residentId': req.user._id }
            : { assigned_role: req.user.role };

    const complaints = await Complaint.find(query).lean();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                complaints: sortComplaints(complaints),
                role: req.user.role
            },
            'Complaints fetched successfully'
        )
    );
});

export const updateComplaintStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (status !== 'completed') {
        throw new ApiError(400, 'Only completed status updates are supported');
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) {
        throw new ApiError(404, 'Complaint not found');
    }

    if (req.user.role === USER_ROLES.RESIDENT) {
        throw new ApiError(403, 'Residents cannot update complaint status');
    }

    if (complaint.assigned_role !== req.user.role) {
        throw new ApiError(403, 'You can only update complaints assigned to your role');
    }

    complaint.status = 'completed';
    await complaint.save();

    return res.status(200).json(
        new ApiResponse(200, complaint, 'Complaint marked as completed')
    );
});
