import mongoose, { Schema } from 'mongoose';
import { USER_ROLES } from './user.model.js';

const residentDetailsSchema = new Schema(
    {
        residentId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        name: {
            type: String,
            required: true
        },
        flat: {
            type: String,
            required: true
        },
        floor: {
            type: String,
            required: true
        },
        block: {
            type: String,
            required: true
        },
        email: {
            type: String,
            required: true
        }
    },
    { _id: false }
);

const ownerDetailsSchema = new Schema(
    {
        name: {
            type: String,
            default: 'Unknown'
        },
        flat: {
            type: String,
            default: 'N/A'
        },
        block: {
            type: String,
            default: 'N/A'
        }
    },
    { _id: false }
);

const complaintSchema = new Schema(
    {
        complaint_type: {
            type: String,
            enum: ['general', 'vehicle'],
            default: 'general'
        },
        description: {
            type: String,
            required: true,
            trim: true
        },
        image_url: {
            type: String,
            default: ''
        },
        category: {
            type: String,
            required: true,
            trim: true
        },
        priority: {
            type: String,
            enum: ['High', 'Low'],
            required: true
        },
        assigned_role: {
            type: String,
            enum: [
                USER_ROLES.ADMIN,
                USER_ROLES.SECURITY,
                USER_ROLES.ELECTRICIAN,
                USER_ROLES.PLUMBER,
                USER_ROLES.STRUCTURAL_TECHNICIAN
            ],
            required: true
        },
        status: {
            type: String,
            enum: ['pending', 'completed'],
            default: 'pending'
        },
        resident_details: {
            type: residentDetailsSchema,
            required: true
        },
        sender_id: {
            type: Schema.Types.ObjectId,
            ref: 'User'
        },
        owner_id: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },
        plate_number: {
            type: String,
            default: ''
        },
        owner_details: {
            type: ownerDetailsSchema,
            default: undefined
        }
    },
    { timestamps: true }
);

export const Complaint = mongoose.model('Complaint', complaintSchema);
