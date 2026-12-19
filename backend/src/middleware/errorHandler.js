export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;

  if (error?.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(error.errors).map((item) => item.message),
    });
  }

  if (error?.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier' });
  }

  if (error?.code === 11000) {
    if (error.keyPattern?.email) {
      return res.status(409).json({ message: 'An account with that email already exists' });
    }
    if (error.keyPattern?.skillId && error.keyPattern?.fromUserId) {
      return res.status(409).json({ message: 'You already have a pending request for this skill' });
    }
    return res.status(409).json({ message: 'A record with that value already exists' });
  }

  const status = Number.isInteger(error?.statusCode)
    ? error.statusCode
    : Number.isInteger(error?.status) && error.status < 500
      ? error.status
      : 500;
  if (status >= 500) console.error(error);

  return res.status(status).json({
    message: status >= 500
      ? 'Internal server error'
      : error.type === 'entity.parse.failed'
        ? 'Invalid JSON request body'
        : error.type === 'entity.too.large'
          ? 'Request body too large'
          : error.message,
  });
}
