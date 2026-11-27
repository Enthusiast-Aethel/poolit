export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Express 4 doesn't catch async errors, so we wrap every handler
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;

  // Handle multer-specific errors
  if (err.code === "LIMIT_FILE_SIZE") {
    status = 400;
    message = "File too large. Maximum size is 4MB.";
  } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
    status = 400;
    message = "Unexpected file field in upload.";
  } else if (err.name === "SyntaxError" && err.message.includes("Unexpected token")) {
    status = 400;
    message = "Invalid request format.";
  } else if (["ValidationError", "CastError"].includes(err.name) || err.code === 11000) {
    status = 400;
  }

  if (status === 500) console.error(err);
  res.status(status).json({ message });
};