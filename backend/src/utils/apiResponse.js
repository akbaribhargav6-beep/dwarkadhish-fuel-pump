class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function ok(res, data, meta) {
  return res.status(200).json({ success: true, data, meta });
}

function created(res, data) {
  return res.status(201).json({ success: true, data });
}

function noContent(res) {
  return res.status(204).send();
}

module.exports = { ApiError, ok, created, noContent };
