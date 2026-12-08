import mongoose from 'mongoose';
import { ROLES, ROLE_LIST } from '../config/constants.js';

const userSchema = new mongoose.Schema(
  {
    campusId: {
      type: String,
      required: [true, 'Campus ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: 3,
      maxlength: 32,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ROLE_LIST,
      default: ROLES.COMPLAINANT,
      required: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      validate: {
        validator(value) {
          if (this.role === ROLES.DEPARTMENT_STAFF) {
            return Boolean(value);
          }
          return true;
        },
        message: 'departmentId is required for DEPARTMENT_STAFF users',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, departmentId: 1 });

export const User = mongoose.model('User', userSchema);
