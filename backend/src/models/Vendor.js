import mongoose from 'mongoose';

export const DEFAULT_REQUIRED_DOCUMENTS = [
  'tax_certificate',
  'business_registration',
  'bank_verification',
];

const vendorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    registrationNumber: {
      type: String,
      default: '',
      trim: true,
    },
    taxId: {
      type: String,
      default: '',
      trim: true,
    },
    contactName: {
      type: String,
      default: '',
      trim: true,
    },
    contactEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    bankAccountName: {
      type: String,
      default: '',
      trim: true,
    },
    bankAccountNumber: {
      type: String,
      default: '',
      trim: true,
    },
    bankName: {
      type: String,
      default: '',
      trim: true,
    },
    requiredDocuments: {
      type: [String],
      default: () => [...DEFAULT_REQUIRED_DOCUMENTS],
    },
    status: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'pending',
      index: true,
    },
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    validationResults: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    aiAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    decisionExplanation: {
      type: String,
      default: '',
    },
    followUpMessage: {
      type: String,
      default: '',
    },
    lastWorkflowRunId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkflowRun',
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

vendorSchema.index({ userId: 1, createdAt: -1 });
vendorSchema.index({ userId: 1, status: 1, createdAt: -1 });
vendorSchema.index({ userId: 1, taxId: 1 });
vendorSchema.index({ userId: 1, registrationNumber: 1 });

export const Vendor = mongoose.model('Vendor', vendorSchema);
