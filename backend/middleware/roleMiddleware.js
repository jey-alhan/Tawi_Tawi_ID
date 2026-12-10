
const ALLOWED_ROLES = [
    "resident",
    "barangay_officer",
    "super_admin"
];

const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication is required."
            });
        }

        // Prevent routes from authorizing removed or invalid roles.
        const invalidRoles = allowedRoles.filter(
            role => !ALLOWED_ROLES.includes(role)
        );

        if (invalidRoles.length > 0) {
            console.error(
                "Invalid roles configured in route:",
                invalidRoles
            );

            return res.status(500).json({
                success: false,
                message: "Route authorization is incorrectly configured."
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to perform this action."
            });
        }

        next();
    };
};

module.exports = {
    authorize
};
