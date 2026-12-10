
const mongoose = require("mongoose");
const crypto = require("crypto");

const barangaySchema = new mongoose.Schema({
    code: {
        type: String,
        unique: true,
        immutable: true,
        default: () =>
            `BRG-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
    },

    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    municipality: {
        type: String,
        required: true,
        trim: true
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

// Useful when filtering Barangays by municipality.
barangaySchema.index({ municipality: 1, name: 1 });

module.exports = mongoose.model("Barangay", barangaySchema);
