
const express = require("express");

const {
    createVerification,
    getVerifications
} = require("../controllers/verificationController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Only Barangay Officers can create verification records.
router.post(
    "/",
    protect,
    authorize("barangay_officer"),
    createVerification
);

// Barangay Officers and Super Admins can view verification records.
// The controller must filter results by assigned barangay for officers.
router.get(
    "/",
    protect,
    authorize("barangay_officer", "super_admin"),
    getVerifications
);

module.exports = router;
