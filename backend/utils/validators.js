
const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        String(email || "")
    );
};

const isStrongPassword = (password) => {
    return (
        typeof password === "string" &&
        password.length >= 8
    );
};

module.exports = {
    isValidEmail,
    isStrongPassword
};
