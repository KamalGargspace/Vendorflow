import mongoose from 'mongoose';

const workflowStageSchema = new mongoose.Schema(
  {
    stageName: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed', 'skipped', 'unavailable'],
      required: true,
      default: 'pending',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    resultSummary: {
      type: String,
      default: '',
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { _id: false },
);

const workflowRunSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: ['running', 'completed', 'failed'],
      default: 'running',
      index: true,
    },
    currentStage: {
      type: String,
      default: '',
    },
    stages: {
      type: [workflowStageSchema],
      default: [],
    },
    inputSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    outputSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  },
);

workflowRunSchema.index({ userId: 1, startedAt: -1 });
workflowRunSchema.index({ userId: 1, vendorId: 1, startedAt: -1 });

export const WorkflowRun = mongoose.model('WorkflowRun', workflowRunSchema);
