// Errors we throw on purpose. The error handler turns them into JSON responses.
class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;   // HTTP status, e.g. 404
    this.code = code;       // fixed code the frontend can check, e.g. "EVENT_NOT_FOUND"
    this.details = details;
  }
}

function badRequest(message, code = "BAD_REQUEST") {
  return new AppError(400, code, message);
}

function unauthorized(message = "Please log in", code = "UNAUTHORIZED") {
  return new AppError(401, code, message);
}

function forbidden(message = "You don't have access to this") {
  return new AppError(403, "FORBIDDEN", message);
}

function notFound(message = "Not found", code = "NOT_FOUND") {
  return new AppError(404, code, message);
}

function conflict(message, code = "CONFLICT") {
  return new AppError(409, code, message);
}

module.exports = { AppError, badRequest, unauthorized, forbidden, notFound, conflict };
