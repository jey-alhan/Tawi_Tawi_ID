
const crypto = require("crypto");

// Sort object properties recursively to ensure
// consistent JSON serialization before hashing.
const sortObject = (value) => {
    if (Array.isArray(value)) {
        return value.map(sortObject);
    }

    if (value instanceof Date) {
        return value.toISOString();
    }

    if (value !== null && typeof value === "object") {
        return Object.keys(value)
            .sort()
            .reduce((sorted, key) => {
                sorted[key] = sortObject(value[key]);
                return sorted;
            }, {});
    }

    return value;
};

const createRecordHash = (record) => {
    if (
        !record ||
        typeof record !== "object" ||
        Array.isArray(record)
    ) {
        throw new Error("A valid record object is required.");
    }

    const canonical = JSON.stringify(sortObject(record));

    if (!canonical) {
        throw new Error("Unable to serialize the resident record.");
    }

    return crypto
        .createHash("sha256")
        .update(canonical, "utf8")
        .digest("hex");
};

module.exports = {
    createRecordHash
};
