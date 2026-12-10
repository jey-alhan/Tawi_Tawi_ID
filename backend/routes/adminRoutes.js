
const express = require("express");

const {
    getDashboardStats,

    // User Management
    getUsers,
    createUser,
    updateUser,
    updateUserStatus,
    deleteUser,

    // Barangay Management
    getBarangays,
    createBarangay,
    updateBarangay,
    createBarangayOfficer,
    updateBarangayOfficer,
    deleteBarangay,
    updateBarangayStatus,

    // Resident ID Issuance
    issueResidentId
} = require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// ==========================================
// DASHBOARD
// SUPER ADMIN ONLY
// ==========================================

router.get(
    "/dashboard",
    protect,
    authorize("super_admin"),
    getDashboardStats
);

// ==========================================
// USER MANAGEMENT
// SUPER ADMIN ONLY
// ==========================================

router.get(
    "/users",
    protect,
    authorize("super_admin"),
    getUsers
);

router.post(
    "/users",
    protect,
    authorize("super_admin"),
    createUser
);

router.patch(
    "/users/:id",
    protect,
    authorize("super_admin"),
    updateUser
);

router.patch(
    "/users/:id/status",
    protect,
    authorize("super_admin"),
    updateUserStatus
);

router.delete(
    "/users/:id",
    protect,
    authorize("super_admin"),
    deleteUser
);

// ==========================================
// BARANGAY MANAGEMENT
// SUPER ADMIN ONLY
// ==========================================

router.get(
    "/barangays",
    protect,
    authorize("super_admin"),
    getBarangays
);

router.post(
    "/barangays",
    protect,
    authorize("super_admin"),
    createBarangay
);

router.patch(
    "/barangays/:id",
    protect,
    authorize("super_admin"),
    updateBarangay
);

router.patch(
    "/barangays/:id/status",
    protect,
    authorize("super_admin"),
    updateBarangayStatus
);

router.delete(
    "/barangays/:id",
    protect,
    authorize("super_admin"),
    deleteBarangay
);

// ==========================================
// BARANGAY OFFICER ACCOUNT MANAGEMENT
// ONE OFFICER PER BARANGAY
// ==========================================

router.post(
    "/barangays/:id/officer",
    protect,
    authorize("super_admin"),
    createBarangayOfficer
);

router.patch(
    "/barangays/:id/officer",
    protect,
    authorize("super_admin"),
    updateBarangayOfficer
);

// ==========================================
// RESIDENT DIGITAL ID ISSUANCE
// SUPER ADMIN ONLY
// ==========================================

router.patch(
    "/applications/:id/issue-id",
    protect,
    authorize("super_admin"),
    issueResidentId
);

module.exports = router;
