
'use strict';

const Resident = require("../models/Resident");
const Application = require("../models/Application");
const BlockchainRecord = require("../models/BlockchainRecord");
const Barangay = require("../models/Barangay");

const { createRecordHash } = require("../services/hashService");
const { submitResidentProof } = require("../services/blockchainService");

// ==========================================
// HELPER: ESCAPE REGEX
// ==========================================

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ==========================================
// ANCHOR RESIDENT RECORD TO BLOCKCHAIN
// SUPER ADMIN ONLY
// ==========================================

const anchorResidentRecord = async (req, res, next) => {
    try {
        const { residentId } = req.params;

        const resident = await Resident.findById(residentId);

        if (!resident) {
            return res.status(404).json({
                success: false,
                message: "Resident not found."
            });
        }

        if (!resident.residentId) {
            return res.status(400).json({
                success: false,
                message: "Resident ID has not been issued yet."
            });
        }

        if (resident.status !== "verified") {
            return res.status(400).json({
                success: false,
                message: "Only approved residents can be anchored."
            });
        }

        // Confirm that the digital ID has been issued.
        const issuedApplication = await Application.findOne({
            resident: resident._id,
            status: "id_issued"
        });

        if (!issuedApplication) {
            return res.status(400).json({
                success: false,
                message: "The digital Resident ID must be issued before blockchain anchoring."
            });
        }

        // Create a record without personal information.
        const safeRecord = {
            residentId: resident.residentId,
            status: resident.status,
            updatedAt: resident.updatedAt
                ? resident.updatedAt.toISOString()
                : ""
        };

        const recordHash = createRecordHash(safeRecord);

        // Check for an existing record first.
        const existingRecord = await BlockchainRecord.findOne({
            resident: resident._id,
            recordHash
        });

        if (existingRecord) {
            return res.status(200).json({
                success: true,
                message: "This resident record is already anchored.",
                blockchainRecord: existingRecord
            });
        }

        const version = 1;

        // Submit proof to Hyperledger Fabric.
        const submission = await submitResidentProof({
            residentId: resident.residentId,
            recordHash,
            version
        });

        const record = await BlockchainRecord.create({
            resident: resident._id,
            recordHash,
            version,
            transactionId: submission.transactionId || "",
            network: submission.connected
                ? "hyperledger_fabric"
                : "not_connected",
            status: submission.status
        });

        return res.status(201).json({
            success: true,
            message: submission.message,
            blockchainRecord: record
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET BLOCKCHAIN RECORDS
// RESIDENT / BARANGAY OFFICER / SUPER ADMIN
// ==========================================

const getBlockchainRecords = async (req, res, next) => {
    try {
        let filter = {};

        // --------------------------------------
        // RESIDENT: OWN RECORDS ONLY
        // --------------------------------------

        if (req.user.role === "resident") {
            const resident = await Resident.findOne({
                user: req.user._id
            }).select("_id");

            if (!resident) {
                return res.status(404).json({
                    success: false,
                    message: "Resident profile not found."
                });
            }

            filter = {
                resident: resident._id
            };
        }

        // --------------------------------------
        // BARANGAY OFFICER:
        // ASSIGNED BARANGAY RECORDS ONLY
        // --------------------------------------

        else if (req.user.role === "barangay_officer") {
            const barangayId = req.user.barangay?._id ||
                req.user.barangay;

            if (!barangayId) {
                return res.status(403).json({
                    success: false,
                    message: "No barangay is assigned to your account."
                });
            }

            const barangay = await Barangay.findById(barangayId);

            if (!barangay || !barangay.isActive) {
                return res.status(403).json({
                    success: false,
                    message: "Your assigned barangay is unavailable or inactive."
                });
            }

            const residentQuery = {
                "address.barangay": {
                    $regex: "^" + escapeRegex(barangay.name) + "$",
                    $options: "i"
                }
            };

            // Include municipality when stored as a string.
            if (typeof barangay.municipality === "string") {
                residentQuery["address.municipality"] = {
                    $regex: "^" +
                        escapeRegex(barangay.municipality) +
                        "$",
                    $options: "i"
                };
            }

            const residents = await Resident.find(residentQuery)
                .select("_id");

            filter = {
                resident: {
                    $in: residents.map(item => item._id)
                }
            };
        }

        // --------------------------------------
        // SUPER ADMIN: ALL RECORDS
        // --------------------------------------

        else if (req.user.role !== "super_admin") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view blockchain records."
            });
        }

        // --------------------------------------
        // FETCH BLOCKCHAIN RECORDS
        // --------------------------------------

        const records = await BlockchainRecord.find(filter)
            .populate("resident", "residentId status")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: records.length,
            records
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    anchorResidentRecord,
    getBlockchainRecords
};
