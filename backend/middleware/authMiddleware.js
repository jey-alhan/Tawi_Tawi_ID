
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const User = require("../models/User");
const Barangay = require("../models/Barangay");

const ALLOWED_ROLES = [
    "resident",
    "barangay_officer",
    "super_admin"
];

const protect = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required."
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing from environment variables.");

            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured."
            });
        }

        const token = authorization.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is invalid."
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (
            !decoded.id ||
            !mongoose.Types.ObjectId.isValid(decoded.id)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        const user = await User.findById(decoded.id)
            .select("-password");

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "User account is unavailable."
            });
        }

        if (!ALLOWED_ROLES.includes(user.role)) {
            return res.status(403).json({
                success: false,
                message: "Your account role is not authorized."
            });
        }

        // Validate Barangay Officer assignment.
        if (user.role === "barangay_officer") {
            if (!user.barangay) {
                return res.status(403).json({
                    success: false,
                    message: "No barangay is assigned to this account."
                });
            }

            const barangay = await Barangay.findById(user.barangay);

            if (!barangay || barangay.isActive === false) {
                return res.status(403).json({
                    success: false,
                    message: "Assigned barangay is unavailable."
                });
            }

            // Attach the populated Barangay document.
            user.barangay = barangay;
        }

        req.user = user;

        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Authentication token has expired."
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed."
        });
    }
};

module.exports = {
    protect
};
