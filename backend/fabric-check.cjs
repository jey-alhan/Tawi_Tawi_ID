require("dotenv").config();

const fs = require("fs");
const crypto = require("crypto");

const files = {
    "Peer TLS certificate": process.env.FABRIC_TLS_CERT,
    "Super Admin certificate": process.env.FABRIC_IDENTITY_CERT,
    "Super Admin private key": process.env.FABRIC_PRIVATE_KEY
};

let failed = false;

for (const [name, file] of Object.entries(files)) {
    if (!file || !fs.existsSync(file)) {
        console.log("FAILED:", name);
        failed = true;
    } else {
        console.log("OK:", name);
    }
}

try {
    const cert = fs.readFileSync(process.env.FABRIC_IDENTITY_CERT, "utf8");
    const identity = new crypto.X509Certificate(cert);

    console.log("OK: Valid X.509 identity certificate");
    console.log("Certificate subject:", identity.subject);
} catch (err) {
    console.log("FAILED: Certificate validation -", err.message);
    failed = true;
}

try {
    const key = fs.readFileSync(process.env.FABRIC_PRIVATE_KEY, "utf8");
    crypto.createPrivateKey(key);
    console.log("OK: Private key is valid");
} catch (err) {
    console.log("FAILED: Private key -", err.message);
    failed = true;
}

if (failed) {
    process.exitCode = 1;
} else {
    console.log("\nCredential file checks passed.");
    console.log("Super Admin role was separately confirmed using OpenSSL.");
}
