import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcrypt';

export const USER_ROLES = {
    RESIDENT: 'resident',
    ADMIN: 'admin',
    SECURITY: 'security',
    ELECTRICIAN: 'electrician',
    PLUMBER: 'plumber',
    STRUCTURAL_TECHNICIAN: 'structural_technician'
};

const roleValues = Object.values(USER_ROLES);

const domainSchema = new Schema({
    name: { type: String, required: true },
    skills: [{ type: String }]
}, { _id: false });

const userSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        role: {
            type: String,
            enum: roleValues,
            default: USER_ROLES.RESIDENT,
            required: true
        },
        userId: {
            type: String,
            required: true,
            unique: true,
            sparse: true,
            lowercase: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: [true, 'Password is required']
        },
        orgCode: {
            type: String,
            required: true
        },
        doorNo: {
            type: String,
            required: function () {
                return this.role === USER_ROLES.RESIDENT;
            }
        },
        floor: {
            type: String,
            required: function () {
                return this.role === USER_ROLES.RESIDENT;
            }
        },
        block: {
            type: String,
            required: function () {
                return this.role === USER_ROLES.RESIDENT;
            }
        },
        bio: {
            type: String,
            required: function () {
                return this.role === USER_ROLES.RESIDENT;
            }
        },
        achievements: {
            type: String
        },
        occupation: {
            type: String,
            required: function () {
                return this.role === USER_ROLES.RESIDENT;
            }
        },
        domains: [domainSchema],
        openToMentor: {
            type: Boolean,
            default: false
        },
        mentorDomains: [domainSchema],
        profileImage: {
            type: String // Cloudinary URL
        },
        refreshToken: {
            type: String
        }
    },
    { timestamps: true }
);

// Hash password before saving using bcrypt
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Add method to compare password
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

export const User = mongoose.model("User", userSchema);
