import mongoose, { Schema } from 'mongoose';

const faqSchema = new Schema(
    {
        question: {
            type: String,
            trim: true,
            default: ''
        },
        answer: {
            type: String,
            trim: true,
            default: ''
        }
    },
    { _id: false }
);

const chatbotSchema = new Schema(
    {
        orgId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        faqs: {
            type: [faqSchema],
            default: []
        },
        rules: {
            type: [String],
            default: []
        },
        contacts: {
            type: [String],
            default: []
        },
        otherInfo: {
            type: [String],
            default: []
        },
        approvedData: {
            faqs: {
                type: [faqSchema],
                default: []
            },
            rules: {
                type: [String],
                default: []
            },
            contacts: {
                type: [String],
                default: []
            },
            other_info: {
                type: [String],
                default: []
            }
        },
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            default: null
        }
    },
    { timestamps: true }
);

export const Chatbot = mongoose.model('Chatbot', chatbotSchema);
