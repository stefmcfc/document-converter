// Client-safe error: message is shown to the caller as-is, so never put internal
// detail (stack traces, file paths, upstream error bodies) into it.
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

module.exports = ApiError;
