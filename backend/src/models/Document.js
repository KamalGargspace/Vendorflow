import mongoose from 'mongoose';

export const DOCUMENT_TYPES = [
  'tax_certificate',
  'business_registration',
  'bank_verification',
  'compliance_certificate',
  'other',
];

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf', 'image/png', 'image/jpeg'],
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    storageProvider: {
      type: String,
      required: true,
      enum: ['cloudinary', 'local'],
    },
    storageKey: {
      type: String,
      required: true,
    },
    cloudinaryResourceType: {
      type: String,
      default: 'raw',
    },
    documentType: {
      type: String,
      required: true,
      enum: DOCUMENT_TYPES,
      default: 'other',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

documentSchema.index({ userId: 1, vendorId: 1, uploadedAt: -1 });

export const Document = mongoose.model('Document', documentSchema);
