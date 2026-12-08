import mongoose from 'mongoose';
import { CATEGORIES } from '../config/constants.js';

const slaHoursSchema = new mongoose.Schema(
  {
    CRITICAL: { type: Number, required: true, min: 1, default: 4 },
    HIGH: { type: Number, required: true, min: 1, default: 24 },
    MEDIUM: { type: Number, required: true, min: 1, default: 72 },
    LOW: { type: Number, required: true, min: 1, default: 168 },
  },
  { _id: false }
);

const departmentSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Department code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    name: {
      type: String,
      required: [true, 'Department name is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, 'Primary category is required'],
    },
    slaHours: {
      type: slaHoursSchema,
      default: () => ({}),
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
        delete ret.__v;
        return ret;
      },
    },
  }
);

departmentSchema.index({ category: 1, isActive: 1 });

export const Department = mongoose.model('Department', departmentSchema);
