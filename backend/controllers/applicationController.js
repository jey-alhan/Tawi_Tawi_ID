
const mongoose = require("mongoose");

const Application = require("../models/Application");
const Resident = require("../models/Resident");
const Barangay = require("../models/Barangay");
const Verification = require("../models/Verification");

const normalize = (value) =>
    String(value || "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();

const escapeRegex = (value) =>
    String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getOfficerBarangay = async (user) => {
    const barangayId = user?.barangay?._id || user?.barangay;

    if (!barangayId) return null;

    return Barangay.findOne({
        _id: barangayId,
        isActive: true
    });
};

const belongsToBarangay = (resident, barangay) => {
    const residentBarangay = normalize(resident.address?.barangay);
    const assignedBarangay = normalize(barangay.name);

    const residentMunicipality = normalize(
        resident.address?.municipality
    );

    const assignedMunicipality = normalize(
        barangay.municipality
    );

    const sameBarangay = residentBarangay === assignedBarangay;

    const sameMunicipality =
        residentMunicipality === assignedMunicipality ||
        residentMunicipality === "tawi-tawi";

    return sameBarangay && sameMunicipality;
};

// RESIDENT SUBMITS APPLICATION
const submitApplication = async (req, res, next) => {
    try {
        if (req.user.role !== "resident") {
            return res.status(403).json({
                success: false,
                message: "Only residents can submit applications."
            });
        }

        const resident = await Resident.findOne({
            user: req.user._id
        });

        if (!resident) {
            return res.status(400).json({
                success: false,
                message: "Create your resident profile first."
            });
        }

        const {
            applicationType = "new_registration",
            supportingDocuments = []
        } = req.body;

        const allowedTypes = [
            "new_registration",
            "information_update",
            "replacement"
        ];

        if (!allowedTypes.includes(applicationType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application type."
            });
        }

        if (!Array.isArray(supportingDocuments)) {
            return res.status(400).json({
                success: false,
                message: "Supporting documents must be an array."
            });
        }

        const invalidDocument = supportingDocuments.some((document) => {
            return (
                !document ||
                typeof document.documentType !== "string" ||
                !document.documentType.trim() ||
                typeof document.filePath !== "string" ||
                !document.filePath.trim()
            );
        });

        if (invalidDocument) {
            return res.status(400).json({
                success: false,
                message: "Each supporting document needs a document type and file path."
            });
        }

        const existingApplication = await Application.findOne({
            resident: resident._id,
            status: {
                $in: [
                    "submitted",
                    "barangay_review",
                    "approved",
                    "id_issued"
                ]
            }
        });

        if (existingApplication) {
            return res.status(409).json({
                success: false,
                message: "You already have an active or completed application."
            });
        }

        const application = await Application.create({
            resident: resident._id,
            submittedBy: req.user._id,
            applicationType,
            supportingDocuments,
            status: "submitted"
        });

        return res.status(201).json({
            success: true,
            message: "Application submitted successfully.",
            application
        });

    } catch (error) {
        next(error);
    }
};

// GET APPLICATIONS
const getApplications = async (req, res, next) => {
    try {
        let filter = {};

        if (req.user.role === "resident") {
            filter.submittedBy = req.user._id;

        } else if (req.user.role === "barangay_officer") {
            const barangay = await getOfficerBarangay(req.user);

            if (!barangay) {
                return res.status(403).json({
                    success: false,
                    message: "You do not have an active barangay assignment."
                });
            }

            // Find residents registered in the officer's barangay.
            const residents = await Resident.find({
                "address.barangay": {
                    $regex: `^${escapeRegex(barangay.name)}$`,
                    $options: "i"
                }
            }).select("_id address.barangay address.municipality");

            // Validate barangay and municipality.
            const matchingResidents = residents.filter((resident) =>
                belongsToBarangay(resident, barangay)
            );

            filter.resident = {
                $in: matchingResidents.map((resident) => resident._id)
            };

        } else if (req.user.role !== "super_admin") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view applications."
            });
        }

        const applications = await Application.find(filter)
            .populate({
                path: "resident",
                populate: {
                    path: "user",
                    select: "name email"
                }
            })
            .populate("submittedBy", "name email")
            .populate("reviewedBy", "name role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: applications.length,
            applications
        });

    } catch (error) {
        next(error);
    }
};

// BARANGAY OFFICER REVIEWS APPLICATION
const reviewApplication = async (req, res, next) => {
    try {
        const { status, remarks = "" } = req.body;

        const allowedStatuses = [
            "barangay_review",
            "approved",
            "rejected",
            "returned"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application status."
            });
        }

        if (
            typeof remarks !== "string" ||
            remarks.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Remarks must be text with a maximum of 1000 characters."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID."
            });
        }

        if (req.user.role !== "barangay_officer") {
            return res.status(403).json({
                success: false,
                message: "Only Barangay Officers can review applications."
            });
        }

        const barangay = await getOfficerBarangay(req.user);

        if (!barangay) {
            return res.status(403).json({
                success: false,
                message: "You do not have an active barangay assignment."
            });
        }

        const application = await Application.findById(req.params.id);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found."
            });
        }

        const resident = await Resident.findById(application.resident);

        if (!resident) {
            return res.status(404).json({
                success: false,
                message: "Resident record not found."
            });
        }

        if (!belongsToBarangay(resident, barangay)) {
            return res.status(403).json({
                success: false,
                message: "This resident does not belong to your assigned barangay."
            });
        }

        const transitions = {
            submitted: ["barangay_review"],
            barangay_review: [
                "approved",
                "rejected",
                "returned"
            ],
            returned: ["barangay_review"]
        };

        if (!(transitions[application.status] || []).includes(status)) {
            return res.status(409).json({
                success: false,
                message: "Invalid application review transition."
            });
        }

        const cleanRemarks = remarks.trim();
        const reviewedAt = new Date();

        application.status = status;

        application.remarks =
            status === "returned" && !cleanRemarks
                ? "Please correct your application."
                : cleanRemarks;

        application.reviewedBy = req.user._id;
        application.reviewedAt = reviewedAt;

        application.reviewHistory.push({
            reviewer: req.user._id,
            reviewerRole: "barangay_officer",
            status,
            remarks: application.remarks,
            reviewedAt
        });

        // Update resident status after the Barangay decision.
        if (status === "approved") {
            resident.status = "verified";
            await resident.save();
        }

        if (
            status === "rejected" &&
            application.applicationType === "new_registration"
        ) {
            resident.status = "rejected";
            await resident.save();
        }

        await application.save();

        // Record Barangay verification audit.
        if (["approved", "rejected", "returned"].includes(status)) {
            const decision =
                status === "approved" ? "verified" : status;

            await Verification.create({
                resident: resident._id,
                application: application._id,
                officer: req.user._id,
                level: "barangay",
                decision,
                remarks: application.remarks
            });
        }

        return res.status(200).json({
            success: true,
            message:
                status === "approved"
                    ? "Application approved. Awaiting Super Admin ID issuance."
                    : status === "rejected"
                        ? "Application rejected."
                        : status === "returned"
                            ? "Application returned for correction."
                            : "Application is now under Barangay review.",
            application
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    submitApplication,
    getApplications,
    reviewApplication
};
