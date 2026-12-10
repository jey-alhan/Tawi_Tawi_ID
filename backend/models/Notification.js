
'use strict';

const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },

    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },

    type: {
        type: String,
        enum: [
            "general",
            "application_submitted",
            "application_received",
            "application_review",
            "application_approved",
            "application_rejected",
            "application_returned",
            "resident_id_issued",
            "blockchain_anchored",
            "system"
        ],
        default: "general"
    },

    isRead: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

// Efficient notification queries.
notificationSchema.index({
    recipient: 1,
    createdAt: -1
});

notificationSchema.index({
    recipient: 1,
    isRead: 1
});

module.exports = mongoose.model("Notification", notificationSchema);
