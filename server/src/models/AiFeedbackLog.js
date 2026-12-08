import mongoose from 'mongoose';

const aiFeedbackLogSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
    },
    aiSuggestedCategory: {
      type: String,
      default: null,
    },
    humanSelectedCategory: {
      type: String,
      required: true,
    },
    aiSuggestedPriority: {
      type: String,
      default: null,
    },
    humanSelectedPriority: {
      type: String,
      required: true,
    },
    aiSuggestedDepartment: {
      type: String,
      default: null,
    },
    humanSelectedDepartment: {
      type: String,
      required: true,
    },
    overriddenBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

aiFeedbackLogSchema.index({ complaintId: 1 });
aiFeedbackLogSchema.index({ createdAt: -1 });

export const AiFeedbackLog = mongoose.model('AiFeedbackLog', aiFeedbackLogSchema);
