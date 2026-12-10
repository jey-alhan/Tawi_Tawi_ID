
require("dotenv").config();

const mongoose = require("mongoose");

const User = require("./models/User");
const Resident = require("./models/Resident");
const Application = require("./models/Application");
const Barangay = require("./models/Barangay");

async function checkBarangayData() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("\n========== DATABASE ==========");
        console.log("Connected:", mongoose.connection.name);

        // 1. Check Barangay Officer assignment
        const officers = await User.find({
            role: "barangay_officer"
        }).select("name role barangay");

        console.log("\n========== BARANGAY OFFICERS ==========");

        for (const officer of officers) {
            const barangay = await Barangay.findById(
                officer.barangay
            ).select("name municipality isActive");

            console.log({
                officer: officer.name,
                assignedBarangay: barangay
            });
        }

        // 2. Check resident addresses
        const residents = await Resident.find({})
            .select("address.barangay address.municipality");

        console.log("\n========== RESIDENT ADDRESSES ==========");
        console.log("Total residents:", residents.length);

        for (const resident of residents) {
            console.log({
                residentId: resident._id.toString(),
                barangay: resident.address?.barangay,
                municipality: resident.address?.municipality
            });
        }

        // 3. Check applications and their resident references
        const applications = await Application.find({})
            .select("resident status");

        console.log("\n========== APPLICATIONS ==========");
        console.log("Total applications:", applications.length);

        for (const application of applications) {
            const resident = await Resident.findById(
                application.resident
            ).select("address.barangay address.municipality");

            console.log({
                applicationId: application._id.toString(),
                status: application.status,
                residentId: application.resident?.toString(),
                residentBarangay: resident?.address?.barangay,
                residentMunicipality: resident?.address?.municipality
            });
        }

        console.log("\n========== DIAGNOSTIC COMPLETE ==========");

    } catch (error) {
        console.error("Diagnostic error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

checkBarangayData();
