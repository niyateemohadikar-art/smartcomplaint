import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/index.js';
import { ROLES } from '../config/constants.js';
import { getEnvConfig } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const registerSchema = z.object({
  campusId: z.string().trim().min(3).max(32),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

function issueJwtToken(user) {
  const { jwtSecret, jwtExpiresIn } = getEnvConfig({ requireSecrets: false });
  const secret = jwtSecret || process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('JWT secret is not configured', 500, 'AUTH_CONFIG_ERROR');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      campusId: user.campusId,
      departmentId: user.departmentId ? user.departmentId.toString() : null,
    },
    secret,
    { expiresIn: jwtExpiresIn }
  );
}

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || 'Invalid registration payload',
        400,
        'VALIDATION_ERROR',
        parsed.error.issues
      );
    }

    const { campusId, fullName, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();
    const normalizedCampusId = campusId.toUpperCase();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { campusId: normalizedCampusId }],
    }).lean();

    if (existing) {
      throw new AppError(
        'An account with this email or campus ID already exists',
        409,
        'ACCOUNT_EXISTS'
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Public registration is strictly locked to COMPLAINANT role
    const createdUser = await User.create({
      campusId: normalizedCampusId,
      fullName,
      email: normalizedEmail,
      passwordHash,
      role: ROLES.COMPLAINANT,
      departmentId: null,
    });

    const token = issueJwtToken(createdUser);
    res.status(201).json({
      success: true,
      data: {
        token,
        user: createdUser.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || 'Valid email and password are required',
        400,
        'VALIDATION_ERROR'
      );
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .populate('departmentId', 'code name category slaHours');

    if (!user || !user.isActive || !user.passwordHash) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const token = issueJwtToken(user);
    res.json({
      success: true,
      data: {
        token,
        user: user.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id)
      .populate('departmentId', 'code name category slaHours')
      .lean();

    if (!user) {
      throw new AppError('Authenticated user not found', 404, 'USER_NOT_FOUND');
    }

    res.json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}
