export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const payload = {
      success: false,
      message: err.message,
      code: err.code,
    };
    if (err.details) payload.details = err.details;
    return res.status(err.statusCode).json(payload);
  }

  if (err?.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages[0] || 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: messages,
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid identifier format for ${err.path}`,
      code: 'INVALID_ID',
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}`,
      code: 'DUPLICATE_RESOURCE',
    });
  }

  if (err?.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds maximum allowed size (5 MB)'
        : err.message;
    return res.status(400).json({
      success: false,
      message,
      code: 'UPLOAD_ERROR',
    });
  }

  if (
    err?.name === 'MongoNetworkError' ||
    err?.name === 'MongooseServerSelectionError' ||
    err?.code === 8000 ||
    err?.code === 18
  ) {
    console.error('[ResolveAI Database Error]', err?.code || err?.name, err?.message);
    const isAuth =
      err?.code === 8000 || err?.code === 18 || /bad auth|authentication failed/i.test(err?.message || '');
    return res.status(503).json({
      success: false,
      message: isAuth
        ? 'Database authentication failed. Verify MONGO_URI credentials.'
        : 'Database connection unavailable. Please try again shortly.',
      code: isAuth ? 'DATABASE_AUTH_FAILED' : 'DATABASE_UNAVAILABLE',
    });
  }

  console.error('[ResolveAI Error]', err);
  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
