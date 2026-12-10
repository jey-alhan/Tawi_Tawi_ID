
const express = require("express");

const {
    anchorResidentRecord,
    getBlockchainRecords
} = require("../controllers/blockchainController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Only Super Admin can anchor resident records.
router.post(
    "/anchor/:residentId",
    protect,
    authorize("super_admin"),
    anchorResidentRecord
);

// Residents, Barangay Officers, and Super Admins can view records.
// The controller filters records based on the user's role.
router.get(
    "/records",
    protect,
    authorize("resident", "barangay_officer", "super_admin"),
    getBlockchainRecords
);

module.exports = router;
