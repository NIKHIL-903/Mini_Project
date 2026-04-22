import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { User, USER_ROLES } from '../models/user.model.js';
import { generateAccessToken, generateRefreshToken } from '../utils/token.utils.js';
import { uploadOnCloudinary } from '../utils/cloudinary.js';
import jwt from 'jsonwebtoken';
import { isResidentRole } from '../utils/role.utils.js';
import { getVehiclesForResident, syncVehiclesForResident, sanitizeVehicleNumbers } from '../utils/vehicle.utils.js';

/**
 * Register a new user
 */
const registerUser = asyncHandler(async (req, res) => {
    // Extract fields from request
    const {
        name,
        email,
        password,
        userId,
        orgCode,
        doorNo,
        floor,
        block,
        bio,
        achievements,
        occupation,
        role = USER_ROLES.RESIDENT
    } = req.body;

    const normalizedRole = String(role).toLowerCase();
    const isResident = isResidentRole(normalizedRole);

    if (!Object.values(USER_ROLES).includes(normalizedRole)) {
        throw new ApiError(400, 'Invalid role selected');
    }

    // Parse JSON strings from multipart/form-data
    let domains_parsed = [];
    let mentorDomains_parsed = [];
    let vehiclesParsed = [];
    let isOpenToMentor = req.body.openToMentor === "true"; // Parse string boolean

    if (req.body.domains) {
        try {
            domains_parsed = JSON.parse(req.body.domains);
        } catch {
            throw new ApiError(400, "Invalid format for domains");
        }
    }

    if (req.body.mentorDomains) {
        try {
            mentorDomains_parsed = JSON.parse(req.body.mentorDomains);
        } catch {
            throw new ApiError(400, "Invalid format for mentorDomains");
        }
    }

    if (req.body.vehicles) {
        try {
            vehiclesParsed = JSON.parse(req.body.vehicles);
        } catch {
            throw new ApiError(400, 'Invalid format for vehicles');
        }
    }

    // Validate mentorDomains based on openToMentor
    if (isResident && isOpenToMentor) {
        if (!Array.isArray(mentorDomains_parsed) || mentorDomains_parsed.length === 0) {
            throw new ApiError(400, "Must provide at least 1 mentor domain when openToMentor is true");
        }
        
        // Every mentor domain must have at least 1 skill
        const isValidMentorDomains = mentorDomains_parsed.every(
            domain => domain.name && Array.isArray(domain.skills) && domain.skills.length > 0
        );

        if (!isValidMentorDomains) {
            throw new ApiError(400, "Each mentor domain must have at least 1 skill");
        }
    } else {
        if (req.body.mentorDomains && mentorDomains_parsed.length > 0) {
            throw new ApiError(400, "Cannot provide mentorDomains when openToMentor is false");
        }
        mentorDomains_parsed = []; // Clear it just in case
    }

    // Validate required fields
    if (!name || !email || !password || !orgCode || !userId) {
        throw new ApiError(400, "All required fields must be provided");
    }

    if (isResident && (!doorNo || !floor || !block || !bio || !occupation)) {
        throw new ApiError(400, 'Residents must complete the full registration form');
    }

    if (!isResident && (req.body.domains || req.body.mentorDomains || req.body.openToMentor === 'true')) {
        throw new ApiError(400, 'Non-resident roles cannot register with a skill profile');
    }

    const { sanitizedVehicles } = isResident
        ? sanitizeVehicleNumbers(vehiclesParsed)
        : { sanitizedVehicles: [] };

    // Checking organization code validity
    const { Organization } = await import('../models/organization.model.js');
    const isValidOrg = await Organization.findOne({ orgCode });
    if (!isValidOrg) {
        throw new ApiError(400, "Invalid organization code");
    }

    // Check if user already exists
    const existedUserByEmail = await User.findOne({ email });
    if (existedUserByEmail) {
        throw new ApiError(409, "User with email already exists");
    }

    const normalizedUserId = String(userId).trim().toLowerCase();
    const existedUserByUserId = await User.findOne({ userId: normalizedUserId });
    if (existedUserByUserId) {
        throw new ApiError(409, "User with userId already exists");
    }

    // Handle profile image upload (optional)
    let profileImageLocalPath = req.file?.path;
    let profileImage = "";
    if (profileImageLocalPath) {
        const avatar = await uploadOnCloudinary(profileImageLocalPath);
        if (avatar) {
            profileImage = avatar.url;
        }
    }

    // Create new user
    const userPayload = {
        name,
        email,
        password,
        userId: normalizedUserId,
        role: normalizedRole,
        orgCode,
        achievements,
        domains: isResident ? domains_parsed : [],
        openToMentor: isResident ? isOpenToMentor : false,
        mentorDomains: isResident ? mentorDomains_parsed : [],
        profileImage: profileImage
    };

    if (isResident) {
        userPayload.doorNo = doorNo;
        userPayload.block = block;
        userPayload.bio = bio;
        userPayload.floor = floor;
        userPayload.occupation = occupation;
    }

    const user = await User.create(userPayload);

    if (sanitizedVehicles.length > 0) {
        try {
            await syncVehiclesForResident({
                ownerId: user._id,
                ownerName: user.name,
                orgCode: user.orgCode,
                vehicles: sanitizedVehicles
            });
        } catch (error) {
            await User.findByIdAndDelete(user._id);
            throw error;
        }
    }

    // Generate access token and refresh token
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Store refresh token in DB
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    // Remove sensitive data
    const createdUser = await User
        .findById(user._id)
        .select("-password -refreshToken");

    if (!createdUser) {
        throw new ApiError(500, "User registration failed");
    }

    return res.status(201).json(
        new ApiResponse(
            201,
            { user: createdUser, accessToken, refreshToken },
            "User registered successfully"
        )
    );
});

/**
 * Login user and return tokens
 */
const loginUser = asyncHandler(async (req, res) => {
    const { identifier, email, userId, password, role } = req.body;
    const loginIdentifier = String(identifier || email || userId || '').trim().toLowerCase();

    if (!loginIdentifier || !password) {
        throw new ApiError(400, "Username or email and password are required");
    }

    // Find user by email or userId
    const user = await User.findOne({
        $or: [
            { email: loginIdentifier },
            { userId: loginIdentifier }
        ]
    });

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    if (role && user.role !== String(role).toLowerCase()) {
        throw new ApiError(401, 'Invalid user credentials');
    }

    // Compare password using bcrypt
    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid user credentials");
    }

    // Generate access token and refresh token
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Store refresh token in DB
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    // Return tokens
    return res.status(200).json(
        new ApiResponse(200, { user: loggedInUser, accessToken, refreshToken }, "User logged in successfully")
    );
});

/**
 * Refresh access token
 */
const refreshAccessToken = asyncHandler(async (req, res) => {
    // Receive refresh token
    const incomingRefreshToken = req.cookies?.refreshToken || req.body.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request");
    }

    try {
        // Verify refresh token
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.JWT_REFRESH_SECRET
        );

        const user = await User.findById(decodedToken?._id);

        if (!user) {
            throw new ApiError(401, "Invalid refresh token");
        }

        if (incomingRefreshToken !== user?.refreshToken) {
            throw new ApiError(401, "Refresh token is expired or used");
        }

        // Generate new tokens
        const accessToken = generateAccessToken(user._id);
        const newRefreshToken = generateRefreshToken(user._id);

        user.refreshToken = newRefreshToken;
        await user.save({ validateBeforeSave: false });

        // Return new token
        return res.status(200).json(
            new ApiResponse(200, { accessToken, refreshToken: newRefreshToken }, "Access token refreshed")
        );
    } catch (error) {
        console.error("Token Refresh Error:", error?.message || "Invalid refresh token");
        throw new ApiError(401, error?.message || "Invalid refresh token");
    }
});

/**
 * Logout user
 */
const logoutUser = asyncHandler(async (req, res) => {
    // Remove refresh token from DB
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1 // this removes the field from document
            }
        },
        {
            new: true
        }
    );

    // Return success response
    return res.status(200).json(
        new ApiResponse(200, {}, "User logged out successfully")
    );
});

/**
 * Get current authenticated user
 */
const getMe = asyncHandler(async (req, res) => {
    const vehicles = req.user.role === USER_ROLES.RESIDENT
        ? await getVehiclesForResident(req.user._id)
        : [];

    return res.status(200).json(
        new ApiResponse(200, { ...req.user.toObject(), vehicles }, "User fetched successfully")
    );
});

export { registerUser, loginUser, refreshAccessToken, logoutUser, getMe };
