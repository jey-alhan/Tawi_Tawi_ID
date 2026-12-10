
require("dotenv").config();

const crypto = require("crypto");

const {
    evaluateTransaction,
    submitTransactionWithId,
    disconnectFromFabric
} = require("../blockchain/gateway/fabricGateway");

const testResidentId = "TAWI-ID-FABRIC-WRITE-TEST-2026";

const testHash = crypto
    .createHash("sha256")
    .update("TAWI-ID synthetic blockchain integration test only")
    .digest("hex");

const metadata = JSON.stringify({
    barangayCode: "TEST-BRG",
    version: 1
});

function printDetailedError(error, level = 0) {
    if (!error || level > 5) return;

    const indent = "  ".repeat(level);

    console.error(`${indent}Error name:`, error.name);
    console.error(`${indent}Error message:`, error.message);
    console.error(`${indent}Error code:`, error.code);
    console.error(`${indent}Error details:`, error.details);

    if (error.metadata && typeof error.metadata.getMap === "function") {
        console.error(
            `${indent}gRPC metadata:`,
            error.metadata.getMap()
        );
    }

    if (error.cause) {
        console.error(`${indent}Nested cause:`);
        printDetailedError(error.cause, level + 1);
    }

    if (error.errors && Array.isArray(error.errors)) {
        for (const nestedError of error.errors) {
            console.error(`${indent}Additional error:`);
            printDetailedError(nestedError, level + 1);
        }
    }

    if (error.stack) {
        console.error(`${indent}Stack:`, error.stack);
    }
}

async function testBlockchainWrite() {
    try {
        console.log("Checking test reference...");

        const exists = await evaluateTransaction(
            "ResidentRecordExists",
            testResidentId
        );

        if (exists.trim() !== "true" && exists.trim() !== "false") {
            throw new Error(
                "Unexpected response from ResidentRecordExists."
            );
        }

        if (exists.trim() === "false") {
            console.log("Test reference does not exist. Submitting...");

            const submission = await submitTransactionWithId(
                "RegisterResidentRecord",
                testResidentId,
                testHash,
                metadata
            );

            console.log("Transaction submitted successfully.");
            console.log("Transaction ID:", submission.transactionId);
            console.log("Commit status:", submission.status);
            console.log("Block number:", submission.status.blockNumber);
        } else {
            console.log(
                "Test reference already exists. Checking its hash..."
            );
        }

        console.log("Reading record back from Fabric...");

        const result = await evaluateTransaction(
            "GetResidentRecord",
            testResidentId
        );

        const record = JSON.parse(result);

        if (record.recordHash !== testHash) {
            throw new Error("Stored hash does not match the test hash.");
        }

        if (record.status !== "ACTIVE") {
            throw new Error("Unexpected blockchain record status.");
        }

        console.log("\nBLOCKCHAIN WRITE TEST PASSED");
        console.log("Resident reference:", record.residentId);
        console.log("Record hash:", record.recordHash);
        console.log("Record status:", record.status);
        console.log("Record version:", record.version);
        console.log("Metadata:", JSON.stringify(record.metadata));

    } catch (error) {
        console.error("\nBLOCKCHAIN WRITE TEST FAILED");
        printDetailedError(error);

        process.exitCode = 1;

    } finally {
        try {
            await disconnectFromFabric();
            console.log("\nFabric connection closed.");
        } catch (disconnectError) {
            console.error(
                "Fabric disconnect error:",
                disconnectError.message
            );
        }
    }
}

testBlockchainWrite();
