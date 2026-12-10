
'use strict';

const mongoose = require("mongoose");

const Verification = require("../models/Verification");
const Resident = require("../models/Resident");
const Barangay = require("../models/Barangay");

// ==========================================
// HELPER: GET ASSIGNED BARANGAY
// ==========================================

const getAssignedBarangay = async (req) => {
    const barangayId = req.user.barangay?._id ||
        req.user.barangay;

    if (!barangayId) {
        return null;
    }

    return Barangay.findById(barangayId);
};

// ==========================================
// HELPER: CHECK RESIDENT BARANGAY
// ==========================================

const belongsToBarangay = (resident, barangay) => {
    const residentBarangay = resident.address?.barangay || "";
    const residentMunicipality = resident.address?.municipality || "";

    return (
        residentBarangay.trim().toLowerCase() ===
            barangay.name.trim().toLowerCase() &&
        (
            !barangay.municipality ||
            residentMunicipality.trim().toLowerCase() ===
                String(barangay.municipality).trim().toLowerCase()
        )
    );
};

// ==========================================
// CREATE VERIFICATION
// BARANGAY OFFICER ONLY
// ==========================================

const createVerification = async (req, res, next) => {
    try {
        const {
            residentId,
            level,
            decision,
            remarks = ""
        } = req.body;

        // Only barangay verification is supported.
        if (
            !residentId ||
            level !== "barangay" ||
            !["verified", "rejected", "returned"].includes(decision)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid barangay verification information."
            });
        }

        if (req.user.role !== "barangay_officer") {
            return res.status(403).json({
                success: false,
                message: "Only Barangay Officers can create verification records."
            });
        }

        if (typeof remarks !== "string" || remarks.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Remarks must not exceed 1000 characters."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(residentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resident ID."
            });
        }

        const resident = await Resident.findById(residentId);

        if (!resident) {
            return res.status(404).json({
                success: false,
                message: "Resident not found."
            });
        }

        const barangay = await getAssignedBarangay(req);

        if (!barangay || !barangay.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your assigned barangay is unavailable or inactive."
            });
        }

        if (!belongsToBarangay(resident, barangay)) {
            return res.status(403).json({
                success: false,
                message: "You cannot verify residents outside your assigned barangay."
            });
        }

        // Prevent duplicate verification after final decision.
        if (
            decision === "verified" &&
            resident.status === "verified"
        ) {
            return res.status(409).json({
                success: false,
                message: "This resident has already been verified."
            });
        }

        const verification = await Verification.create({
            resident: resident._id,
            officer: req.user._id,
            level: "barangay",
            decision,
            remarks: remarks.trim()
        });

        // Update resident status based on the decision.
        if (decision === "verified") {
            resident.status = "verified";
        } else if (decision === "rejected") {
            resident.status = "rejected";
        }

        // Returned applications should remain pending at resident level.
        if (decision !== "returned") {
            await resident.save();
        }

        return res.status(201).json({
            success: true,
            message: "Barangay verification recorded successfully.",
            verification
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET VERIFICATIONS
// BARANGAY OFFICER / SUPER ADMIN
// ==========================================

const getVerifications = async (req, res, next) => {
    try {
        let filter = {};

        if (req.user.role === "barangay_officer") {
            const barangay = await getAssignedBarangay(req);

            if (!barangay || !barangay.isActive) {
                return res.status(403).json({
                    success: false,
                    message: "Your assigned barangay is unavailable or inactive."
                });
            }

            const residents = await Resident.find({
                "address.barangay": {
                    $regex: "^" + barangay.name.replace(
                        /[.*+?^${}()|[\]\\]/g,
                        "\\$&"
                    ) + "$",
                    $options: "i"
                },
                "address.municipality": {
                    $regex: "^" + String(barangay.municipality || "").replace(
                        /[.*+?^${}()|[\]\\]/g,
                        "\\$&"
                    ) + "$",
                    $options: "i"
                }
            }).select("_id");

            filter = {
                resident: {
                    $in: residents.map(item => item._id)
                }
            };

        } else if (req.user.role !== "super_admin") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view verification records."
            });
        }

        const verifications = await Verification.find(filter)
            .populate("resident", "residentId firstName lastName address status")
            .populate("officer", "name email role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: verifications.length,
            verifications
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    createVerification,
    getVerifications
};
