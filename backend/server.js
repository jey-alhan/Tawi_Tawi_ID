
require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const residentRoutes = require("./routes/residentRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const verificationRoutes = require("./routes/verificationRoutes");
const blockchainRoutes = require("./routes/blockchainRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const {
    notFound,
    errorHandler
} = require("./middleware/errorMiddleware");

const app = express();

// Check whether an IP belongs to a private local network.
const isPrivateIPv4 = (ip) => {
    const parts = ip.split(".").map(Number);

    if (
        parts.length !== 4 ||
        parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)
    ) {
        return false;
    }

    return (
        parts[0] === 10 ||
        parts[0] === 192 && parts[1] === 168 ||
        parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31
    );
};

// CORS configuration for local offline LAN access.
const allowedOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(item => item.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests without an Origin header, such as local health checks.
        if (!origin) {
            return callback(null, true);
        }

        try {
            const url = new URL(origin);
            const hostname = url.hostname;

            const isLocalhost =
                hostname === "localhost" ||
                hostname === "127.0.0.1";

            const isLocalNetwork = isPrivateIPv4(hostname);

            const isConfiguredOrigin =
                allowedOrigins.includes(origin);

            if (
                isLocalhost ||
                isLocalNetwork ||
                isConfiguredOrigin
            ) {
                return callback(null, true);
            }

            return callback(new Error("Origin not allowed by CORS"));
        } catch (error) {
            return callback(new Error("Invalid request origin"));
        }
    },
    credentials: true
}));

// Request body parsers.
app.use(express.json({ limit: "2mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "2mb"
}));

// Static uploads.
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// API welcome route.
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to TAWI-ID API",
        network: "Local LAN ready"
    });
});

// API routes.
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/residents", residentRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/verifications", verificationRoutes);
app.use("/api/blockchain", blockchainRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// Error handling must remain last.
app.use(notFound);
app.use(errorHandler);

// Start backend.
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        // Listen on all network interfaces for LAN access.
        app.listen(PORT, "0.0.0.0", () => {
            console.log("================================");
            console.log("       TAWI-ID BACKEND");
            console.log("================================");
            console.log(`Local: http://localhost:${PORT}`);
            console.log(`Health: http://localhost:${PORT}/api/health`);
            console.log("Network: Listening on 0.0.0.0");
            console.log("CORS: Local network access enabled");
            console.log("Database: Connected");
            console.log("================================");
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error.message
        );

        process.exit(1);
    }
};

startServer();
