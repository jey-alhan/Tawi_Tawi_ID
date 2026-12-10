
const User = require("../models/User");

const getUsers = async (req, res, next) => {
    try {
        const users = await User.find()
            .select("name email role isActive createdAt")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: users.length,
            users
        });

    } catch (error) {
        next(error);
    }
};

const updateUserRole = async (req, res, next) => {
    try {
        const { role } = req.body;

        const allowedRoles = [
            "resident",
            "barangay_officer",
            "municipal_admin",
            "super_admin"
        ];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user role."
            });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.json({
            success: true,
            message: "User role updated.",
            user
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUsers,
    updateUserRole
};
