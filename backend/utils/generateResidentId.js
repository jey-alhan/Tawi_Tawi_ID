
const crypto = require("crypto");

const generateResidentId = () => {
    const randomId = crypto
        .randomBytes(5)
        .toString("hex")
        .toUpperCase();

    return `TWI-${randomId}`;
};

module.exports = generateResidentId;
