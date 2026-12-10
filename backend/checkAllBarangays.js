
require("dotenv").config();

const mongoose = require("mongoose");
const Barangay = require("./models/Barangay");
const User = require("./models/User");

async function checkAllBarangays() {
    try {
        await mongoose.connect(
            "mongodb://127.0.0.1:27017/tawi_id"
        );

        const barangays = await Barangay.find().lean();

        console.log("\n========== BARANGAY RECORDS ==========");

        for (const barangay of barangays) {
            const officer = await User.findOne({
                role: "barangay_officer",
                barangay: barangay._id
            }).lean();

            console.log({
                id: String(barangay._id),
                name: barangay.name,
                municipality: barangay.municipality,
                isActive: barangay.isActive,
                officer: officer
                    ? officer.name
                    : "NO OFFICER"
            });
        }

        console.log("\nTOTAL BARANGAYS:", barangays.length);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

checkAllBarangays();
