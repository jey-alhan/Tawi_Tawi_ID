
const mongoose = require("mongoose");
const crypto = require("crypto");

const User = require("../models/User");
const Resident = require("../models/Resident");
const Application = require("../models/Application");
const Barangay = require("../models/Barangay");
const Notification = require("../models/Notification");

const ALLOWED_ROLES = [
    "resident",
    "barangay_officer",
    "super_admin"
];

// ==========================================
// GENERATE UNIQUE RESIDENT ID
// ==========================================

const generateResidentId = async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
        const residentId =
            `TAWI-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const existing = await Resident.findOne({ residentId });

        if (!existing) {
            return residentId;
        }
    }

    throw new Error("Unable to generate a unique Resident ID.");
};

// ==========================================
// DASHBOARD STATISTICS
// ==========================================

const getDashboardStats = async (req, res, next) => {
    try {
        const [
            users,
            residents,
            barangays,
            pendingApplications,
            approvedApplications,
            issuedIDs
        ] = await Promise.all([
            User.countDocuments(),
            Resident.countDocuments(),
            Barangay.countDocuments(),
            Application.countDocuments({
                status: {
                    $in: ["submitted", "barangay_review"]
                }
            }),
            Application.countDocuments({
                status: "approved"
            }),
            Application.countDocuments({
                status: "id_issued"
            })
        ]);

        return res.json({
            success: true,
            stats: {
                users,
                residents,
                barangays,
                pendingApplications,
                approvedApplications,
                issuedIDs
            }
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET USERS
// ==========================================

const getUsers = async (req, res, next) => {
    try {
        const filter = {};

        if (req.query.role && req.query.role !== "all") {
            if (!ALLOWED_ROLES.includes(req.query.role)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid user role."
                });
            }

            filter.role = req.query.role;
        }

        if (req.query.status === "active") {
            filter.isActive = true;
        } else if (req.query.status === "inactive") {
            filter.isActive = false;
        }

        if (req.query.search) {
            const escaped = req.query.search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            if (escaped) {
                filter.$or = [
                    { name: { $regex: escaped, $options: "i" } },
                    { email: { $regex: escaped, $options: "i" } }
                ];
            }
        }

        const users = await User.find(filter)
            .select("-password")
            .populate("barangay", "name code municipality")
            .sort({ createdAt: -1 })
            .lean();

        return res.json({
            success: true,
            total: users.length,
            users
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// CREATE USER ACCOUNT
// ==========================================

const createUser = async (req, res, next) => {
    try {
        const { name, email, password, role, barangayId } = req.body;

        if (!name?.trim() || !email?.trim() || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Name, email, password, and role are required."
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user role."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingEmail = await User.findOne({
            email: normalizedEmail
        });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: "This email address is already registered."
            });
        }

        let assignedBarangay = null;

        if (role === "barangay_officer") {
            if (!barangayId || !mongoose.isValidObjectId(barangayId)) {
                return res.status(400).json({
                    success: false,
                    message: "A valid barangay must be selected."
                });
            }

            const barangay = await Barangay.findById(barangayId);

            if (!barangay || !barangay.isActive) {
                return res.status(400).json({
                    success: false,
                    message: "Barangay not found or inactive."
                });
            }

            const existingOfficer = await User.findOne({
                role: "barangay_officer",
                barangay: barangay._id
            });

            if (existingOfficer) {
                return res.status(409).json({
                    success: false,
                    message: "This barangay already has an officer account."
                });
            }

            assignedBarangay = barangay._id;

        } else if (barangayId) {
            return res.status(400).json({
                success: false,
                message: "Only Barangay Officers can be assigned to a barangay."
            });
        }

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            role,
            barangay: assignedBarangay,
            isActive: true
        });

        return res.status(201).json({
            success: true,
            message: "User account created successfully.",
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                barangay: user.barangay,
                isActive: user.isActive,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email or barangay officer assignment already exists."
            });
        }

        next(error);
    }
};

// ==========================================
// UPDATE USER ACCOUNT
// ==========================================

const updateUser = async (req, res, next) => {
    try {
        const { name, email, password, role, barangayId } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        const isSelf = String(user._id) === String(req.user._id);

        if (isSelf && role && role !== user.role) {
            return res.status(400).json({
                success: false,
                message: "You cannot change your own account role."
            });
        }

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty."
                });
            }

            user.name = name.trim();
        }

        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Email cannot be empty."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const duplicateEmail = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: user._id }
            });

            if (duplicateEmail) {
                return res.status(409).json({
                    success: false,
                    message: "Email address is already in use."
                });
            }

            user.email = normalizedEmail;
        }

        if (password !== undefined && password !== "") {
            if (typeof password !== "string" || password.length < 8) {
                return res.status(400).json({
                    success: false,
                    message: "Password must contain at least 8 characters."
                });
            }

            user.password = password;
        }

        if (role !== undefined) {
            if (!ALLOWED_ROLES.includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid user role."
                });
            }

            if (
                user.role === "super_admin" &&
                role !== "super_admin" &&
                user.isActive
            ) {
                const count = await User.countDocuments({
                    role: "super_admin",
                    isActive: true
                });

                if (count <= 1) {
                    return res.status(400).json({
                        success: false,
                        message: "Cannot demote the last active Super Admin."
                    });
                }
            }

            user.role = role;
        }

        if (user.role === "barangay_officer") {
            const targetBarangayId =
                barangayId !== undefined ? barangayId : user.barangay;

            if (
                !targetBarangayId ||
                !mongoose.isValidObjectId(targetBarangayId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "A valid barangay assignment is required."
                });
            }

            const barangay = await Barangay.findById(targetBarangayId);

            if (!barangay || !barangay.isActive) {
                return res.status(400).json({
                    success: false,
                    message: "Assigned barangay not found or inactive."
                });
            }

            const duplicateOfficer = await User.findOne({
                role: "barangay_officer",
                barangay: barangay._id,
                _id: { $ne: user._id }
            });

            if (duplicateOfficer) {
                return res.status(409).json({
                    success: false,
                    message: "This barangay already has another officer account."
                });
            }

            user.barangay = barangay._id;

        } else {
            user.barangay = null;
        }

        await user.save();

        const updatedUser = await User.findById(user._id)
            .select("-password")
            .populate("barangay", "name code municipality");

        return res.json({
            success: true,
            message: "User account updated successfully.",
            user: updatedUser
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email or barangay officer assignment already exists."
            });
        }

        next(error);
    }
};

// ==========================================
// ACTIVATE / DEACTIVATE USER
// ==========================================

const updateUserStatus = async (req, res, next) => {
    try {
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "A valid account status is required."
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        if (String(user._id) === String(req.user._id) && !isActive) {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own account."
            });
        }

        if (user.role === "super_admin" && user.isActive && !isActive) {
            const count = await User.countDocuments({
                role: "super_admin",
                isActive: true
            });

            if (count <= 1) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot deactivate the last active Super Admin."
                });
            }
        }

        if (user.role === "barangay_officer" && isActive) {
            const barangay = await Barangay.findById(user.barangay);

            if (!barangay || !barangay.isActive) {
                return res.status(400).json({
                    success: false,
                    message: "Activate the assigned barangay first."
                });
            }
        }

        user.isActive = isActive;
        await user.save();

        return res.json({
            success: true,
            message: `User account ${isActive ? "activated" : "deactivated"} successfully.`
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// DELETE USER (SOFT DELETE)
// ==========================================

const deleteUser = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        if (String(user._id) === String(req.user._id)) {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own account."
            });
        }

        if (user.role === "super_admin" && user.isActive) {
            const count = await User.countDocuments({
                role: "super_admin",
                isActive: true
            });

            if (count <= 1) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot deactivate the last active Super Admin."
                });
            }
        }

        user.isActive = false;
        await user.save();

        return res.json({
            success: true,
            message: "User account deactivated successfully."
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET BARANGAYS
// ==========================================

const getBarangays = async (req, res, next) => {
    try {
        const filter = {};

        if (req.query.status === "active") {
            filter.isActive = true;
        } else if (req.query.status === "inactive") {
            filter.isActive = false;
        }

        if (req.query.search) {
            const escaped = req.query.search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            if (escaped) {
                filter.$or = [
                    { name: { $regex: escaped, $options: "i" } },
                    { municipality: { $regex: escaped, $options: "i" } },
                    { code: { $regex: escaped, $options: "i" } }
                ];
            }
        }

        const barangays = await Barangay.find(filter)
            .sort({ municipality: 1, name: 1 })
            .lean();

        const officers = await User.find({
            role: "barangay_officer",
            barangay: {
                $in: barangays.map(item => item._id)
            }
        })
            .select("name email isActive lastLogin barangay")
            .lean();

        const officerMap = new Map(
            officers.map(officer => [
                String(officer.barangay),
                officer
            ])
        );

        const results = barangays.map(barangay => ({
            ...barangay,
            officer: officerMap.get(String(barangay._id)) || null
        }));

        return res.json({
            success: true,
            total: results.length,
            barangays: results
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// CREATE BARANGAY
// ==========================================

const createBarangay = async (req, res, next) => {
    try {
        const { name, municipality } = req.body;

        if (!name?.trim() || !municipality?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Barangay name and municipality are required."
            });
        }

        const existing = await Barangay.findOne({
            name: name.trim()
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "This barangay already exists."
            });
        }

        const barangay = await Barangay.create({
            name: name.trim(),
            municipality: municipality.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Barangay created successfully.",
            barangay
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Barangay name or code already exists."
            });
        }

        next(error);
    }
};

// ==========================================
// UPDATE BARANGAY
// ==========================================

const updateBarangay = async (req, res, next) => {
    try {
        const { name, municipality } = req.body;

        if (!name?.trim() || !municipality?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Barangay name and municipality are required."
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barangay ID."
            });
        }

        const barangay = await Barangay.findById(req.params.id);

        if (!barangay) {
            return res.status(404).json({
                success: false,
                message: "Barangay not found."
            });
        }

        const duplicate = await Barangay.findOne({
            name: name.trim(),
            _id: { $ne: barangay._id }
        });

        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: "Another barangay already uses this name."
            });
        }

        barangay.name = name.trim();
        barangay.municipality = municipality.trim();

        await barangay.save();

        return res.json({
            success: true,
            message: "Barangay updated successfully.",
            barangay
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// CREATE BARANGAY OFFICER
// ==========================================

const createBarangayOfficer = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (!name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password are required."
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barangay ID."
            });
        }

        const barangay = await Barangay.findById(req.params.id);

        if (!barangay || !barangay.isActive) {
            return res.status(400).json({
                success: false,
                message: "Barangay not found or inactive."
            });
        }

        const existingOfficer = await User.findOne({
            role: "barangay_officer",
            barangay: barangay._id
        });

        if (existingOfficer) {
            return res.status(409).json({
                success: false,
                message: "This barangay already has an officer account."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingEmail = await User.findOne({
            email: normalizedEmail
        });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: "This email address is already registered."
            });
        }

        const officer = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            role: "barangay_officer",
            barangay: barangay._id,
            isActive: true
        });

        return res.status(201).json({
            success: true,
            message: "Barangay Officer account created successfully.",
            officer: {
                _id: officer._id,
                name: officer.name,
                email: officer.email,
                role: officer.role,
                barangay: officer.barangay,
                isActive: officer.isActive
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An officer is already assigned to this barangay or the email is already registered."
            });
        }

        next(error);
    }
};

// ==========================================
// UPDATE BARANGAY OFFICER
// ==========================================

const updateBarangayOfficer = async (req, res, next) => {
    try {
        const { name, email, password, isActive } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barangay ID."
            });
        }

        const barangay = await Barangay.findById(req.params.id);

        if (!barangay) {
            return res.status(404).json({
                success: false,
                message: "Barangay not found."
            });
        }

        const officer = await User.findOne({
            role: "barangay_officer",
            barangay: barangay._id
        });

        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "No officer account is assigned to this barangay."
            });
        }

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Officer name cannot be empty."
                });
            }

            officer.name = name.trim();
        }

        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Officer email cannot be empty."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const duplicate = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: officer._id }
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Email address is already in use."
                });
            }

            officer.email = normalizedEmail;
        }

        if (password !== undefined && password !== "") {
            if (typeof password !== "string" || password.length < 8) {
                return res.status(400).json({
                    success: false,
                    message: "Password must contain at least 8 characters."
                });
            }

            officer.password = password;
        }

        if (isActive !== undefined) {
            if (typeof isActive !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid account status."
                });
            }

            if (isActive && !barangay.isActive) {
                return res.status(400).json({
                    success: false,
                    message: "Activate the barangay before activating its officer."
                });
            }

            officer.isActive = isActive;
        }

        await officer.save();

        return res.json({
            success: true,
            message: "Officer account updated successfully.",
            officer: {
                _id: officer._id,
                name: officer.name,
                email: officer.email,
                role: officer.role,
                isActive: officer.isActive
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email address is already registered."
            });
        }

        next(error);
    }
};

// ==========================================
// DEACTIVATE BARANGAY
// ==========================================

const deleteBarangay = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barangay ID."
            });
        }

        const barangay = await Barangay.findById(req.params.id);

        if (!barangay) {
            return res.status(404).json({
                success: false,
                message: "Barangay not found."
            });
        }

        barangay.isActive = false;
        await barangay.save();

        await User.updateOne(
            {
                role: "barangay_officer",
                barangay: barangay._id
            },
            {
                $set: { isActive: false }
            }
        );

        return res.json({
            success: true,
            message: "Barangay deactivated. Its officer account has also been deactivated."
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// UPDATE BARANGAY STATUS
// ==========================================

const updateBarangayStatus = async (req, res, next) => {
    try {
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "A valid status is required."
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barangay ID."
            });
        }

        const barangay = await Barangay.findById(req.params.id);

        if (!barangay) {
            return res.status(404).json({
                success: false,
                message: "Barangay not found."
            });
        }

        barangay.isActive = isActive;
        await barangay.save();

        if (!isActive) {
            await User.updateOne(
                {
                    role: "barangay_officer",
                    barangay: barangay._id
                },
                {
                    $set: { isActive: false }
                }
            );
        }

        return res.json({
            success: true,
            message: `Barangay ${isActive ? "activated" : "deactivated"} successfully.`
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// SUPER ADMIN ISSUES RESIDENT ID
// ==========================================

const issueResidentId = async (req, res, next) => {
    try {
        if (req.user.role !== "super_admin") {
            return res.status(403).json({
                success: false,
                message: "Only Super Admin can issue Resident IDs."
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID."
            });
        }

        const application = await Application.findById(req.params.id);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found."
            });
        }

        if (application.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Only Barangay-approved applications can receive a Resident ID."
            });
        }

        const resident = await Resident.findById(application.resident);

        if (!resident) {
            return res.status(404).json({
                success: false,
                message: "Resident record not found."
            });
        }

        if (resident.status !== "verified") {
            return res.status(400).json({
                success: false,
                message: "Resident must be verified by the Barangay before ID issuance."
            });
        }

        if (!resident.residentId) {
            resident.residentId = await generateResidentId();
            await resident.save();
        }

        const issuedAt = new Date();

        application.status = "id_issued";
        application.reviewedBy = req.user._id;
        application.reviewedAt = issuedAt;

        application.reviewHistory.push({
            reviewer: req.user._id,
            reviewerRole: "super_admin",
            status: "id_issued",
            remarks: "Digital Resident ID issued successfully.",
            reviewedAt: issuedAt
        });

        await application.save();

        // Notify resident after successful ID issuance.
        try {
            await Notification.create({
                recipient: resident.user,
                title: "Digital Resident ID Issued",
                message: `Your TAWI-ID has been issued successfully. Your Resident ID is ${resident.residentId}. You can now view your digital ID in your resident portal.`,
                type: "resident_id_issued"
            });
        } catch (notificationError) {
            console.error(
                "Resident ID notification failed:",
                notificationError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: "Digital Resident ID issued successfully.",
            resident: {
                _id: resident._id,
                residentId: resident.residentId,
                firstName: resident.firstName,
                middleName: resident.middleName,
                lastName: resident.lastName,
                suffix: resident.suffix,
                status: resident.status
            },
            application
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    getDashboardStats,

    getUsers,
    createUser,
    updateUser,
    updateUserStatus,
    deleteUser,

    getBarangays,
    createBarangay,
    updateBarangay,
    deleteBarangay,
    updateBarangayStatus,

    createBarangayOfficer,
    updateBarangayOfficer,

    issueResidentId
};
