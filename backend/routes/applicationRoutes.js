const express = require("express");

const {
    submitApplication,
    getApplications,
    reviewApplication
} = require("../controllers/applicationController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.post(
    "/",
    protect,
    authorize("resident"),
    submitApplication
);

router.get(
    "/",
    protect,
    authorize(
        "resident",
        "barangay_officer",
        "super_admin"
    ),
    getApplications
);

router.patch(
    "/:id/review",
    protect,
    authorize("barangay_officer"),
    reviewApplication
);

module.exports = router;