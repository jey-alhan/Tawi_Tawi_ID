
'use strict';

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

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
// HELPER: RESIDENT BARANGAY FILTER
// ==========================================

const getBarangayResidentFilter = (barangay) => {
    const filter = {
        "address.barangay": {
            $regex: "^" + barangay.name.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            ) + "$",
            $options: "i"
        }
    };

    if (typeof barangay.municipality === "string") {
        filter["address.municipality"] = {
            $regex: "^" + barangay.municipality.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            ) + "$",
            $options: "i"
        };
    }

    return filter;
};

// ==========================================
// HELPER: DELETE OLD PROFILE PHOTO
// ==========================================

const deleteOldPhoto = (photoPath) => {
    if (
        !photoPath ||
        !photoPath.startsWith("/uploads/residents/")
    ) {
        return;
    }

    const filePath = path.join(
        __dirname,
        "..",
        photoPath.replace(/^\/+/, "")
    );

    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error("Unable to delete old profile photo:", error.message);
    }
};

// ==========================================
// CREATE RESIDENT PROFILE
// RESIDENT ONLY
// ==========================================

const createResident = async (req, res, next) => {
    try {
        const {
            firstName,
            middleName,
            lastName,
            suffix,
            birthDate,
            sex,
            contactNumber,
            address
        } = req.body;

        if (
            !firstName ||
            !lastName ||
            !birthDate ||
            !sex ||
            !address?.houseStreet ||
            !address?.barangay
        ) {
            return res.status(400).json({
                success: false,
                message: "Please complete all required resident information."
            });
        }

        const parsedBirthDate = new Date(birthDate);

        if (
            Number.isNaN(parsedBirthDate.getTime()) ||
            parsedBirthDate > new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid birth date."
            });
        }

        const existing = await Resident.findOne({
            user: req.user._id
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Resident profile already exists."
            });
        }

        const resident = await Resident.create({
            user: req.user._id,
            firstName: firstName.trim(),
            middleName: middleName?.trim() || "",
            lastName: lastName.trim(),
            suffix: suffix?.trim() || "",
            birthDate: parsedBirthDate,
            sex,
            contactNumber: contactNumber?.trim() || "",
            address,
            status: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Resident profile created successfully. You can now submit your application.",
            resident
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A resident profile already exists for this account."
            });
        }

        next(error);
    }
};

// ==========================================
// GET MY RESIDENT PROFILE
// RESIDENT ONLY
// ==========================================

const getMyResident = async (req, res, next) => {
    try {
        const resident = await Resident.findOne({
            user: req.user._id
        }).populate("user", "name email");

        if (!resident) {
            return res.status(404).json({
                success: false,
                message: "Resident profile not found."
            });
        }

        return res.status(200).json({
            success: true,
            resident
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// UPDATE MY RESIDENT PROFILE
// RESIDENT ONLY
// ==========================================

const updateMyResident = async (req, res, next) => {
    try {
        const resident = await Resident.findOne({
            user: req.user._id
        });

        if (!resident) {
            return res.status(404).json({
                success: false,
                message: "Resident profile not found. Please complete your resident registration first."
            });
        }

        const {
            firstName,
            middleName,
            lastName,
            suffix,
            birthDate,
            sex,
            contactNumber
        } = req.body;

        let address = req.body.address;

        if (typeof address === "string") {
            try {
                address = JSON.parse(address);
            } catch {
                return res.status(400).json({
                    success: false,
                    message: "Invalid address information."
                });
            }
        }

        if (
            !firstName?.trim() ||
            !lastName?.trim() ||
            !birthDate ||
            !sex ||
            !address?.houseStreet?.trim() ||
            !address?.barangay?.trim() ||
            !address?.municipality?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please complete all required profile information."
            });
        }

        const parsedBirthDate = new Date(birthDate);

        if (
            Number.isNaN(parsedBirthDate.getTime()) ||
            parsedBirthDate > new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid birth date."
            });
        }

        const allowedSex = [
            "male",
            "female",
            "other",
            "prefer_not_to_say"
        ];

        if (!allowedSex.includes(sex)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sex selection."
            });
        }

        resident.firstName = firstName.trim();
        resident.middleName = middleName?.trim() || "";
        resident.lastName = lastName.trim();
        resident.suffix = suffix?.trim() || "";
        resident.birthDate = parsedBirthDate;
        resident.sex = sex;
        resident.contactNumber = contactNumber?.trim() || "";

        resident.address = {
            houseStreet: address.houseStreet.trim(),
            barangay: address.barangay.trim(),
            municipality: address.municipality.trim(),
            province: address.province?.trim() || "Tawi-Tawi"
        };

        // Only update the picture when a new one was uploaded.
        const oldPhotoPath = resident.photoPath;

        if (req.file) {
            resident.photoPath =
                `/uploads/residents/${req.file.filename}`;
        }

        await resident.save();

        if (req.file && oldPhotoPath !== resident.photoPath) {
            deleteOldPhoto(oldPhotoPath);
        }

        const updatedResident = await Resident.findById(
            resident._id
        ).populate("user", "name email");

        return res.status(200).json({
            success: true,
            message: "Your resident profile has been updated successfully.",
            resident: updatedResident
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET RESIDENTS
// BARANGAY OFFICER / SUPER ADMIN
// ==========================================

const getResidents = async (req, res, next) => {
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

            filter = getBarangayResidentFilter(barangay);

        } else if (req.user.role !== "super_admin") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view all residents."
            });
        }

        const residents = await Resident.find(filter)
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: residents.length,
            residents
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET RESIDENT BY ID
// ACCESS BASED ON ROLE
// ==========================================

const getResidentById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resident ID."
            });
        }

        let filter = {
            _id: id
        };

        if (req.user.role === "resident") {
            filter.user = req.user._id;

        } else if (req.user.role === "barangay_officer") {
            const barangay = await getAssignedBarangay(req);

            if (!barangay || !barangay.isActive) {
                return res.status(403).json({
                    success: false,
                    message: "Your assigned barangay is unavailable or inactive."
                });
            }

            filter = {
                ...filter,
                ...getBarangayResidentFilter(barangay)
            };

        } else if (req.user.role !== "super_admin") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this resident."
            });
        }

        const resident = await Resident.findOne(filter)
            .populate("user", "name email");

        if (!resident) {
            return res.status(404).json({
                success: false,
                message: "Resident not found or you do not have permission to view this profile."
            });
        }

        return res.status(200).json({
            success: true,
            resident
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    createResident,
    getMyResident,
    updateMyResident,
    getResidents,
    getResidentById
};
