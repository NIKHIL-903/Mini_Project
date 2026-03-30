import { USER_ROLES } from '../models/user.model.js';

const ELECTRICIAN_CATEGORIES = ['electrical', 'lift_elevator', 'lift', 'elevator'];
const PLUMBER_CATEGORIES = ['water_plumbing', 'water_and_plumbing', 'plumbing', 'sewage'];
const SECURITY_CATEGORIES = ['cleaning', 'parking'];

const normalizeCategory = (category = '') => category.trim().toLowerCase().replace(/[\s&/]+/g, '_');

export const getAssignedRoleForCategory = (category) => {
    const normalized = normalizeCategory(category);

    if (ELECTRICIAN_CATEGORIES.includes(normalized)) {
        return USER_ROLES.ELECTRICIAN;
    }

    if (PLUMBER_CATEGORIES.includes(normalized)) {
        return USER_ROLES.PLUMBER;
    }

    if (SECURITY_CATEGORIES.includes(normalized)) {
        return USER_ROLES.SECURITY;
    }

    if (normalized === 'civil') {
        return USER_ROLES.STRUCTURAL_TECHNICIAN;
    }

    return USER_ROLES.ADMIN;
};

export const isResidentRole = (role) => role === USER_ROLES.RESIDENT;
