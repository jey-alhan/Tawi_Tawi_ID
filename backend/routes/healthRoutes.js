
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

router.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "TAWI-ID Backend is running.",
        database: mongoose.connection.readyState === 1
            ? "Connected"
            : "Disconnected",
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
