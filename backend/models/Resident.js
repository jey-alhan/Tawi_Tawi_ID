
const mongoose = require("mongoose");

const residentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    residentId: {
        type: String,
        unique: true,
        sparse: true
    },
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    middleName: {
        type: String,
        trim: true,
        default: ""
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    suffix: {
        type: String,
        trim: true,
        default: ""
    },
    birthDate: {
        type: Date,
        required: true
    },
    sex: {
        type: String,
        enum: ["male", "female", "other", "prefer_not_to_say"],
        required: true
    },
    contactNumber: {
        type: String,
        trim: true,
        default: ""
    },
    address: {
        houseStreet: {
            type: String,
            required: true
        },
        barangay: {
            type: String,
            required: true
        },
        municipality: {
            type: String,
            required: true,
            default: "Tawi-Tawi"
        },
        province: {
            type: String,
            default: "Tawi-Tawi"
        }
    },
    photoPath: {
        type: String,
        default: ""
    },
    status: {
        type: String,
        enum: ["pending", "verified", "rejected", "inactive"],
        default: "pending"
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Resident", residentSchema);
