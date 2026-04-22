import mongoose, { Schema } from 'mongoose';

const chatMessageSchema = new Schema(
    {
        role: {
            type: String,
            enum: ['user', 'bot'],
            required: true
        },
        text: {
            type: String,
            required: true,
            trim: true
        }
    },
    {
        _id: true,
        timestamps: true
    }
);

const chatSchema = new Schema(
    {
        orgId: {
            type: String,
            required: true,
            trim: true
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        messages: {
            type: [chatMessageSchema],
            default: []
        }
    },
    { timestamps: true }
);

chatSchema.index({ orgId: 1, userId: 1 }, { unique: true });

export const Chat = mongoose.model('Chat', chatSchema);
