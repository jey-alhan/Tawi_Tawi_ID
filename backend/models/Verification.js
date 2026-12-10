
'use strict';

const mongoose = require("mongoose");

const verificationSchema = new mongoose.Schema({
    resident: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Resident",
        required: true,
        index: true
    },

    application: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Application",
        default: null,
        index: true
    },

    officer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    level: {
        type: String,
        enum: ["barangay"],
        default: "barangay",
        required: true
    },

    decision: {
        type: String,
        enum: ["verified", "rejected", "returned"],
        required: true
    },

    remarks: {
        type: String,
        trim: true,
        default: "",
        maxlength: 1000
    }

}, {
    timestamps: true
});

// Efficient verification history queries.
verificationSchema.index({
    resident: 1,
    createdAt: -1
});

verificationSchema.index({
    application: 1,
    createdAt: -1
});

module.exports = mongoose.model("Verification", verificationSchema);
