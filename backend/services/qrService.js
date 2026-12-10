
const QRCode = require("qrcode");

const generateResidentQr = async (residentId) => {
    const baseUrl =
        process.env.PUBLIC_APP_URL || "http://localhost:5173";

    const verificationUrl =
        `${baseUrl}/verify/${encodeURIComponent(residentId)}`;

    return QRCode.toDataURL(verificationUrl);
};

module.exports = {
    generateResidentQr
};
