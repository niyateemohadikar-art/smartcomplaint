import { AppError } from './errorHandler.js';

function hasUnsafeKey(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) {
    return obj.some(hasUnsafeKey);
  }
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      return true;
    }
    if (hasUnsafeKey(obj[key])) {
      return true;
    }
  }
  return false;
}

export function rejectNoSqlOperators(req, _res, next) {
  if (hasUnsafeKey(req.body) || hasUnsafeKey(req.query) || hasUnsafeKey(req.params)) {
    return next(
      new AppError('Request contains disallowed operator keys', 400, 'INVALID_INPUT_KEYS')
    );
  }
  return next();
}
