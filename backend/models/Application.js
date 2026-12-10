
const mongoose = require("mongoose");

const reviewHistorySchema = new mongoose.Schema({
    reviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    reviewerRole: {
        type: String,
        enum: [
            "barangay_officer",
            "super_admin"
        ],
        required: true
    },

    status: {
        type: String,
        enum: [
            "barangay_review",
            "approved",
            "rejected",
            "returned",
            "id_issued"
        ],
        required: true
    },

    remarks: {
        type: String,
        trim: true,
        default: "",
        maxlength: 1000
    },

    reviewedAt: {
        type: Date,
        default: Date.now
    }

}, {
    _id: false
});

const applicationSchema = new mongoose.Schema({
    resident: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Resident",
        required: true,
        index: true
    },

    submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    applicationType: {
        type: String,
        enum: [
            "new_registration",
            "information_update",
            "replacement"
        ],
        default: "new_registration",
        required: true
    },

    supportingDocuments: [
        {
            documentType: {
                type: String,
                required: true,
                trim: true
            },

            filePath: {
                type: String,
                required: true
            },

            uploadedAt: {
                type: Date,
                default: Date.now
            }
        }
    ],

    status: {
        type: String,
        enum: [
            "submitted",
            "barangay_review",
            "approved",
            "rejected",
            "returned",
            "id_issued"
        ],
        default: "submitted",
        required: true
    },

    remarks: {
        type: String,
        trim: true,
        default: "",
        maxlength: 1000
    },

    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    reviewedAt: {
        type: Date,
        default: null
    },

    reviewHistory: {
        type: [reviewHistorySchema],
        default: []
    }

}, {
    timestamps: true
});

// Application lookup indexes.
applicationSchema.index({
    resident: 1,
    status: 1
});

applicationSchema.index({
    submittedBy: 1,
    createdAt: -1
});

applicationSchema.index({
    status: 1,
    createdAt: -1
});

module.exports = mongoose.model("Application", applicationSchema);
