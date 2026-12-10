const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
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
        required: true,
        minlength: 8,
        select: false
    },

    role: {
        type: String,
        enum: [
            "resident",
            "barangay_officer",
            "super_admin"
        ],
        default: "resident"
    },

    barangay: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Barangay",
        default: null
    },

    isActive: {
        type: Boolean,
        default: true
    },

    lastLogin: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

userSchema.index(
    { barangay: 1 },
    {
        unique: true,
        partialFilterExpression: {
            role: "barangay_officer",
            barangay: { $type: "objectId" }
        }
    }
);

userSchema.pre("validate", function () {
    if (this.role === "barangay_officer" && !this.barangay) {
        this.invalidate(
            "barangay",
            "Barangay Officers must be assigned to a barangay."
        );
    }

    if (this.role !== "barangay_officer" && this.barangay) {
        this.invalidate(
            "barangay",
            "Only Barangay Officers can have a barangay assignment."
        );
    }
});

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);