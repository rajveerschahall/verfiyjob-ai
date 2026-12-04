class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function errorHandler(err, req, res, _next) {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File exceeds the 5 MB upload limit." });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body." });
  }

  const status = Number(err?.statusCode) || 500;
  const message = status >= 500 ? "Internal server error." : err.message || "Request failed.";

  if (status >= 500 && process.env.NODE_ENV !== "test") {
    console.error("[error]", err);
  }
  res.status(status).json({ error: message });
}

module.exports = { AppError, asyncHandler, errorHandler };
