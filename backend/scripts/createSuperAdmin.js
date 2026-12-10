
"use strict";

const path = require("path");
const readline = require("readline");
const mongoose = require("mongoose");
const { stdin, stdout } = require("process");

// Load the backend .env file.
require("dotenv").config({
    path: path.join(__dirname, "..", ".env")
});

const connectDB = require("../config/db");
const User = require("../models/User");

// Ask for ordinary text input.
const ask = (question) => {
    const rl = readline.createInterface({
        input: stdin,
        output: stdout
    });

    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            rl.close();
            resolve(answer.trim());
        });
    });
};

// Ask for a password without displaying the characters.
const askHidden = (question) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
        return ask(question);
    }

    return new Promise((resolve, reject) => {
        let password = "";

        stdout.write(question);
        stdin.setRawMode(true);
        stdin.resume();
        stdin.setEncoding("utf8");

        const cleanup = () => {
            stdin.removeListener("data", onData);
            stdin.setRawMode(false);
            stdout.write("\n");
        };

        const onData = (key) => {
            if (key === "\u0003") {
                cleanup();
                reject(new Error("Operation cancelled."));
                return;
            }

            if (key === "\r" || key === "\n") {
                cleanup();
                resolve(password);
                return;
            }

            if (key === "\u007f" || key === "\b") {
                password = password.slice(0, -1);
                return;
            }

            if (key >= " " && key <= "~") {
                password += key;
            }
        };

        stdin.on("data", onData);
    });
};

const createSuperAdmin = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from backend/.env");
        }

        await connectDB();

        // Do not allow this bootstrap script to create a second Super Admin.
        const existingSuperAdmin = await User.findOne({
            role: "super_admin"
        });

        if (existingSuperAdmin) {
            console.log("\nA Super Admin account already exists.");
            console.log("No new account was created.");
            return;
        }

        console.log("\n=== TAWI-ID SUPER ADMIN SETUP ===\n");

        const name = await ask("Full name: ");
        const email = (await ask("Email address: ")).toLowerCase();

        if (!name || !email) {
            throw new Error("Name and email are required.");
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("Please enter a valid email address.");
        }

        const existingEmail = await User.findOne({ email });

        if (existingEmail) {
            throw new Error(
                "This email is already registered. Use another email address."
            );
        }

        const password = await askHidden("Password (minimum 12 characters): ");

        if (password.length < 12) {
            throw new Error("Password must contain at least 12 characters.");
        }

        const confirmPassword = await askHidden("Confirm password: ");

        if (password !== confirmPassword) {
            throw new Error("Passwords do not match.");
        }

        const user = new User({
            name,
            email,
            password,
            role: "super_admin",
            isActive: true
        });

        // User.js automatically hashes the password before saving.
        await user.save();

        console.log("\nSuper Admin account created successfully.");
        console.log("Name:", user.name);
        console.log("Email:", user.email);
        console.log("Role:", user.role);
        console.log("\nYou can now sign in using the website login page.");

    } catch (error) {
        console.error("\nSuper Admin setup failed:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

createSuperAdmin();
