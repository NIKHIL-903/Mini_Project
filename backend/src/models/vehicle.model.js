import mongoose, { Schema } from 'mongoose';

const vehicleSchema = new Schema(
    {
        plate_number: {
            type: String,
            trim: true
        },
        vehicleNumber: {
            type: String,
            required: true,
            trim: true
        },
        plate_number_normalized: {
            type: String,
            trim: true
        },
        vehicleNumberNormalized: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        personId: {
            type: Schema.Types.ObjectId,
            ref: 'User'
        },
        ownerId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        ownerName: {
            type: String,
            required: true,
            trim: true
        },
        orgCode: {
            type: String,
            required: true,
            trim: true
        }
    },
    { timestamps: true }
);

vehicleSchema.pre('validate', function (next) {
    if (!this.plate_number && this.vehicleNumber) {
        this.plate_number = this.vehicleNumber;
    }

    if (!this.vehicleNumber && this.plate_number) {
        this.vehicleNumber = this.plate_number;
    }

    if (!this.plate_number_normalized && this.vehicleNumberNormalized) {
        this.plate_number_normalized = this.vehicleNumberNormalized;
    }

    if (!this.vehicleNumberNormalized && this.plate_number_normalized) {
        this.vehicleNumberNormalized = this.plate_number_normalized;
    }

    if (!this.personId && this.ownerId) {
        this.personId = this.ownerId;
    }

    if (!this.ownerId && this.personId) {
        this.ownerId = this.personId;
    }

    next();
});

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
