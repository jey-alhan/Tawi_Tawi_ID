
const mongoose = require("mongoose");

const blockchainRecordSchema = new mongoose.Schema({
    resident: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Resident",
        required: true
    },
    recordHash: {
        type: String,
        required: true,
        match: /^[a-fA-F0-9]{64}$/
    },
    transactionId: {
        type: String,
        default: ""
    },
    network: {
        type: String,
        default: "not_connected"
    },
    status: {
        type: String,
        enum: ["pending", "submitted", "confirmed", "failed"],
        default: "pending"
    },
    version: {
        type: Number,
        default: 1,
        min: 1
    },
    errorMessage: {
        type: String,
        default: ""
    }
}, {
    timestamps: true
});

// One blockchain record per resident per version.
blockchainRecordSchema.index(
    { resident: 1, version: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "BlockchainRecord",
    blockchainRecordSchema
);
