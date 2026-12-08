import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { getEnvConfig } from '../config/env.js';
import { AppError } from './errorHandler.js';

export async function verifyToken(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication token is required', 401, 'AUTH_TOKEN_MISSING');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is empty', 401, 'AUTH_TOKEN_MISSING');
    }

    const { jwtSecret } = getEnvConfig({ requireSecrets: false });
    const secret = jwtSecret || process.env.JWT_SECRET;
    if (!secret) {
      throw new AppError('Server authentication is misconfigured', 500, 'AUTH_CONFIG_ERROR');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch {
      throw new AppError('Invalid or expired authentication token', 401, 'AUTH_TOKEN_INVALID');
    }

    const user = await User.findById(decoded.sub).select('-passwordHash').lean();
    if (!user || !user.isActive) {
      throw new AppError('User account not found or deactivated', 401, 'AUTH_USER_INACTIVE');
    }

    req.user = {
      id: user._id.toString(),
      campusId: user.campusId,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      departmentId: user.departmentId ? user.departmentId.toString() : null,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'AUTH_REQUIRED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied for role ${req.user.role}. Required: ${allowedRoles.join(', ')}`,
          403,
          'FORBIDDEN_ROLE'
        )
      );
    }
    return next();
  };
}
