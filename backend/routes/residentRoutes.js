
const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");

const {
    createResident,
    getMyResident,
    updateMyResident,
    getResidents,
    getResidentById
} = require("../controllers/residentController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// ==========================================
// PROFILE PHOTO UPLOAD CONFIGURATION
// ==========================================

const uploadDirectory = path.join(
    __dirname,
    "..",
    "uploads",
    "residents"
);

fs.mkdirSync(uploadDirectory, {
    recursive: true
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        cb(
            null,
            `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${extension}`
        );
    }
});

const uploadResidentPhoto = multer({
    storage,

    limits: {
        fileSize: 3 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(
                new Error("Only JPG, PNG, and WEBP images are allowed.")
            );
        }

        cb(null, true);
    }
});

// ==========================================
// RESIDENT ROUTES
// ==========================================

// Resident creates their own resident profile.
router.post(
    "/",
    protect,
    authorize("resident"),
    createResident
);

// Resident views their own profile.
router.get(
    "/me",
    protect,
    authorize("resident"),
    getMyResident
);

// Resident updates their own profile and optional photo.
router.patch(
    "/me",
    protect,
    authorize("resident"),
    uploadResidentPhoto.single("photo"),
    updateMyResident
);

// Barangay Officers see residents from their assigned barangay.
// Super Admin can see all residents.
router.get(
    "/",
    protect,
    authorize("barangay_officer", "super_admin"),
    getResidents
);

// View an individual resident with controller-level access filtering.
router.get(
    "/:id",
    protect,
    authorize("barangay_officer", "super_admin"),
    getResidentById
);

module.exports = router;
