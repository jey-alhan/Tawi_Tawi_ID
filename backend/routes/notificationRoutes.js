
const express = require("express");

const {
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead
} = require("../controllers/notificationController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Get notifications belonging to the logged-in user.
router.get(
    "/",
    protect,
    getMyNotifications
);

// Mark all notifications as read.
router.patch(
    "/read-all",
    protect,
    markAllNotificationsRead
);

// Mark one notification as read.
router.patch(
    "/:id/read",
    protect,
    markNotificationRead
);

module.exports = router;
