
const notFound = (req, res, next) => {
    const error = new Error(
        `Route not found: ${req.originalUrl}`
    );

    error.statusCode = 404;

    next(error);
};

const errorHandler = (error, req, res, next) => {
    const statusCode =
        error.statusCode ||
        (res.statusCode && res.statusCode !== 200
            ? res.statusCode
            : 500);

    const message =
        statusCode === 500 && process.env.NODE_ENV === "production"
            ? "Internal server error."
            : error.message || "Internal server error.";

    console.error({
        message: error.message,
        method: req.method,
        path: req.originalUrl,
        statusCode
    });

    res.status(statusCode).json({
        success: false,
        statusCode,
        message
    });
};

module.exports = {
    notFound,
    errorHandler
};
