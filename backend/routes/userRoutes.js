
const express = require("express");

const {
    getUsers,
    updateUserRole
} = require("../controllers/userController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Only Super Admin can view all system users.
router.get(
    "/",
    protect,
    authorize("super_admin"),
    getUsers
);

// Only Super Admin can update user roles.
router.patch(
    "/:id/role",
    protect,
    authorize("super_admin"),
    updateUserRole
);

module.exports = router;
