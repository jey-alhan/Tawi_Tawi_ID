
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const {
    isValidEmail,
    isStrongPassword
} = require("../utils/validators");

// ==========================================
// RESIDENT REGISTRATION
// ==========================================

const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password are required."
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address."
            });
        }

        if (!isStrongPassword(password)) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        // Public registration can ONLY create resident accounts.
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            role: "resident",
            barangay: null,
            isActive: true
        });

        return res.status(201).json({
            success: true,
            message: "Resident account registered successfully.",
            token: generateToken(user._id),
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        next(error);
    }
};

// ==========================================
// LOGIN
// RESIDENT / BARANGAY OFFICER / SUPER ADMIN
// ==========================================

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Account is disabled. Contact the Super Admin."
            });
        }

        const allowedRoles = [
            "resident",
            "barangay_officer",
            "super_admin"
        ];

        if (!allowedRoles.includes(user.role)) {
            return res.status(403).json({
                success: false,
                message: "This account role is no longer supported."
            });
        }

        // Ensure Barangay Officers have an assignment.
        if (
            user.role === "barangay_officer" &&
            !user.barangay
        ) {
            return res.status(403).json({
                success: false,
                message: "Your account has no assigned barangay."
            });
        }

        user.lastLogin = new Date();
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token: generateToken(user._id),
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                barangay: user.barangay
            }
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET AUTHENTICATED USER PROFILE
// ==========================================

const getProfile = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user
    });
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    register,
    login,
    getProfile
};
