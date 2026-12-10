
const mongoose = require("mongoose");

const municipalitySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    province: {
        type: String,
        default: "Tawi-Tawi"
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Municipality", municipalitySchema);
