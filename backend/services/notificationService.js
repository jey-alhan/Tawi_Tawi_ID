
const Notification = require("../models/Notification");

const createNotification = async ({
    recipient,
    title,
    message,
    type = "general"
}) => {
    const notification = await Notification.create({
        recipient,
        title,
        message,
        type
    });

    return notification;
};

module.exports = {
    createNotification
};
