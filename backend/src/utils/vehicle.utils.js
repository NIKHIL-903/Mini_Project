import { Vehicle } from '../models/vehicle.model.js';
import { ApiError } from './ApiError.js';

export const normalizeVehicleNumber = (vehicleNumber = '') =>
    String(vehicleNumber).toUpperCase().replace(/[^A-Z0-9]/g, '');

export const sanitizeVehicleNumbers = (vehicles = []) => {
    if (!Array.isArray(vehicles)) {
        throw new ApiError(400, 'Vehicles must be sent as an array');
    }

    const sanitizedVehicles = vehicles
        .map((vehicleNumber) => String(vehicleNumber || '').trim())
        .filter(Boolean);

    const normalizedVehicles = sanitizedVehicles.map(normalizeVehicleNumber);
    const duplicateVehicle = normalizedVehicles.find(
        (vehicleNumber, index) => normalizedVehicles.indexOf(vehicleNumber) !== index
    );

    if (duplicateVehicle) {
        const duplicateOriginal = sanitizedVehicles[normalizedVehicles.indexOf(duplicateVehicle)];
        throw new ApiError(409, `Vehicle number ${duplicateOriginal} is entered more than once`);
    }

    return { sanitizedVehicles, normalizedVehicles };
};

export const findConflictingVehicle = async (normalizedVehicles, ownerId) => {
    if (!normalizedVehicles.length) {
        return null;
    }

    return Vehicle.findOne({
        vehicleNumberNormalized: { $in: normalizedVehicles },
        ownerId: { $ne: ownerId }
    });
};

export const syncVehiclesForResident = async ({
    ownerId,
    ownerName,
    orgCode,
    vehicles
}) => {
    const { sanitizedVehicles, normalizedVehicles } = sanitizeVehicleNumbers(vehicles);
    const conflictingVehicle = await findConflictingVehicle(normalizedVehicles, ownerId);

    if (conflictingVehicle) {
        throw new ApiError(
            409,
            `Vehicle number ${conflictingVehicle.vehicleNumber} is already being registered by someone`
        );
    }

    await Vehicle.deleteMany({ ownerId });

    if (!sanitizedVehicles.length) {
        return [];
    }

    const insertedVehicles = await Vehicle.insertMany(
        sanitizedVehicles.map((vehicleNumber, index) => ({
            plate_number: vehicleNumber,
            vehicleNumber,
            plate_number_normalized: normalizedVehicles[index],
            vehicleNumberNormalized: normalizedVehicles[index],
            personId: ownerId,
            ownerId,
            ownerName,
            orgCode
        }))
    );

    return insertedVehicles;
};

export const getVehiclesForResident = async (ownerId) => {
    const vehicles = await Vehicle.find({ ownerId }).select('vehicleNumber -_id').lean();
    return vehicles.map((vehicle) => vehicle.vehicleNumber);
};
