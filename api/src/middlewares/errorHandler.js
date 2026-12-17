// Last middleware: every error ends up here and becomes one consistent JSON shape:
// { error: { code, message, details?, request_id } }
const { ZodError } = require("zod");
const { AppError } = require("../helpers/errors");

// Postgres error codes we expect from bad input (not bugs).
const PG_UNIQUE = "23505";      // duplicate value, e.g. email already used
const PG_FOREIGN_KEY = "23503"; // points to a row that doesn't exist
const PG_CHECK = "23514";       // breaks a CHECK rule, e.g. capacity <= 0

function errorHandler(err, req, res, next) {
  let status = 500;
  let body = { code: "INTERNAL", message: "Something went wrong" };

  if (err instanceof AppError) {
    status = err.status;
    body = { code: err.code, message: err.message, details: err.details };
  } else if (err instanceof ZodError) {
    status = 400;
    body = {
      code: "VALIDATION_FAILED",
      message: "Some fields are invalid",
      details: err.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    };
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    body = { code: "BAD_JSON", message: "Request body is not valid JSON" };
  } else if (err.type === "entity.too.large") {
    status = 413;
    body = { code: "TOO_LARGE", message: "Request body is too large" };
  } else if (err.code === PG_UNIQUE) {
    status = 409;
    body = { code: "ALREADY_EXISTS", message: "This already exists" };
  } else if (err.code === PG_FOREIGN_KEY || err.code === PG_CHECK) {
    status = 400;
    body = { code: "INVALID_REFERENCE", message: "Invalid data" };
  }

  // 5xx = our bug -> log the full error. 4xx = client mistake -> short log line.
  if (status >= 500) req.log.error({ err }, "unhandled error");
  else req.log.warn({ code: body.code }, body.message);

  res.status(status).json({ error: { ...body, request_id: req.id } });
}

module.exports = { errorHandler };
