import { Vendor } from '../models/Vendor.js';
import { Document } from '../models/Document.js';
import { WorkflowRun } from '../models/WorkflowRun.js';
import { findOwnedVendorOrFail, findOwnedWorkflowRunOrFail } from '../middleware/ownership.middleware.js';
import { recordAuditLog } from './audit.service.js';
import {
  detectDuplicateVendor,
  validateBankNameMatch,
  validateRequiredDocuments,
  validateRequiredFields,
  validateTaxIdFormat,
} from './validation.service.js';
import { analyzeVendorWithGemini } from './gemini.service.js';
import { evaluateOnboardingDecision } from './decision.service.js';
import { serializeVendor } from './vendor.service.js';

export const WORKFLOW_STAGE_NAMES = [
  'Receive vendor submission',
  'Validate required fields',
  'Validate country-specific tax ID format',
  'Check required documents',
  'Verify company and bank account name match',
  'Check for duplicate vendor submissions',
  'Run Gemini AI compliance review',
  'Apply deterministic business rules',
  'Persist vendor record and AI analysis',
  'Persist workflow run and stage results',
  'Generate clear decision explanation',
  'Generate vendor follow-up message',
  'Publish final onboarding result',
];

function createInitialStages() {
  return WORKFLOW_STAGE_NAMES.map((stageName) => ({
    stageName,
    status: 'pending',
    startedAt: null,
    completedAt: null,
    resultSummary: '',
    details: null,
  }));
}

async function runStage(workflowRun, index, fn) {
  const stage = workflowRun.stages[index];
  stage.status = 'running';
  stage.startedAt = new Date();
  workflowRun.currentStage = stage.stageName;
  await workflowRun.save();

  const result = await fn();
  stage.status = result.status || 'completed';
  stage.completedAt = new Date();
  stage.resultSummary = result.resultSummary || '';
  stage.details = result.details || null;
  await workflowRun.save();
  return result.value;
}

export function serializeWorkflowRun(runDoc) {
  const r = typeof runDoc.toObject === 'function' ? runDoc.toObject() : runDoc;
  return {
    id: r._id.toString(),
    userId: r.userId.toString(),
    vendorId: r.vendorId.toString(),
    status: r.status,
    currentStage: r.currentStage,
    stages: r.stages,
    inputSummary: r.inputSummary,
    outputSummary: r.outputSummary,
    startedAt: r.startedAt,
    completedAt: r.completedAt,
    errorMessage: r.errorMessage,
  };
}

/**
 * Execute the full 13-stage vendor onboarding workflow synchronously on the backend.
 */
export async function executeVendorOnboardingWorkflow({
  userId,
  vendorId,
  geminiClientOverride = null,
}) {
  const vendor = await findOwnedVendorOrFail(vendorId, userId);
  const documents = await Document.find({ userId, vendorId: vendor._id }).lean();

  const workflowRun = await WorkflowRun.create({
    userId,
    vendorId: vendor._id,
    status: 'running',
    currentStage: WORKFLOW_STAGE_NAMES[0],
    stages: createInitialStages(),
    inputSummary: {
      companyName: vendor.companyName,
      country: vendor.country,
      documentCount: documents.length,
      requiredDocumentsCount: vendor.requiredDocuments?.length || 0,
    },
    startedAt: new Date(),
  });

  await recordAuditLog({
    userId,
    vendorId: vendor._id,
    action: 'WORKFLOW_STARTED',
    description: `Started onboarding workflow run ${workflowRun._id.toString()}`,
    metadata: { workflowRunId: workflowRun._id.toString() },
  });

  try {
    // Stage 1: Receive vendor submission
    await runStage(workflowRun, 0, async () => ({
      status: 'completed',
      resultSummary: `Received onboarding submission for ${vendor.companyName} (${vendor.country}) with ${documents.length} attached document(s).`,
    }));

    // Stage 2: Validate required fields
    const requiredFields = await runStage(workflowRun, 1, async () => {
      const check = validateRequiredFields(vendor);
      return {
        status: 'completed',
        resultSummary: check.summary,
        details: check,
        value: check,
      };
    });

    // Stage 3: Validate country-specific tax ID format
    const taxId = await runStage(workflowRun, 2, async () => {
      const check = validateTaxIdFormat(vendor.country, vendor.taxId);
      return {
        status: 'completed',
        resultSummary: check.message,
        details: check,
        value: check,
      };
    });

    // Stage 4: Check required documents
    const docCheck = await runStage(workflowRun, 3, async () => {
      const check = validateRequiredDocuments(vendor, documents);
      return {
        status: 'completed',
        resultSummary: check.summary,
        details: check,
        value: check,
      };
    });

    // Stage 5: Verify company and bank account name match
    const bankNameMatch = await runStage(workflowRun, 4, async () => {
      const check = validateBankNameMatch(vendor.companyName, vendor.bankAccountName);
      return {
        status: 'completed',
        resultSummary: check.message,
        details: check,
        value: check,
      };
    });

    // Stage 6: Check for duplicate vendor submissions
    const duplicateCheck = await runStage(workflowRun, 5, async () => {
      const check = await detectDuplicateVendor(Vendor, userId, vendor);
      return {
        status: 'completed',
        resultSummary: check.summary,
        details: check,
        value: check,
      };
    });

    const validationResults = {
      requiredFields,
      taxId,
      documents: docCheck,
      bankNameMatch,
      duplicateCheck,
      evaluatedAt: new Date().toISOString(),
    };

    // Stage 7: Run Gemini AI compliance review
    const aiResult = await runStage(workflowRun, 6, async () => {
      const result = await analyzeVendorWithGemini({
        vendor,
        documents,
        validationResults,
        clientOverride: geminiClientOverride,
      });

      const stageStatus = result.available
        ? 'completed'
        : result.status === 'unavailable'
          ? 'unavailable'
          : 'failed';

      return {
        status: stageStatus,
        resultSummary: result.available
          ? `Gemini (${result.model}) flagged risk as ${result.analysis.riskLevel.toUpperCase()} and recommended "${result.analysis.recommendedAction}".`
          : result.errorMessage,
        details: {
          available: result.available,
          status: result.status,
          model: result.model,
          errorMessage: result.errorMessage,
        },
        value: result,
      };
    });

    // Stage 8: Apply deterministic business rules
    const decision = await runStage(workflowRun, 7, async () => {
      const result = evaluateOnboardingDecision({
        vendor,
        validationResults,
        aiResult,
      });
      return {
        status: 'completed',
        resultSummary: `Deterministic decision engine resolved status="${result.status}" and riskLevel="${result.riskLevel}".`,
        details: {
          status: result.status,
          riskLevel: result.riskLevel,
          hardFailures: result.hardFailures,
        },
        value: result,
      };
    });

    // Stage 9: Persist vendor record and AI analysis
    await runStage(workflowRun, 8, async () => {
      vendor.status = decision.status;
      vendor.riskLevel = decision.riskLevel;
      vendor.validationResults = validationResults;
      vendor.aiAnalysis = aiResult.available
        ? {
            available: true,
            status: 'completed',
            model: aiResult.model,
            analyzedAt: new Date().toISOString(),
            ...aiResult.analysis,
          }
        : {
            available: false,
            status: aiResult.status,
            model: aiResult.model,
            analyzedAt: new Date().toISOString(),
            errorMessage: aiResult.errorMessage,
          };
      vendor.rejectionReason = decision.rejectionReason;
      vendor.decisionExplanation = decision.decisionExplanation;
      vendor.followUpMessage = decision.followUpMessage;
      vendor.lastWorkflowRunId = workflowRun._id;
      await vendor.save();

      return {
        status: 'completed',
        resultSummary: 'Saved vendor validation results, AI analysis, and status to MongoDB.',
      };
    });

    // Stage 10: Persist workflow run and stage results
    await runStage(workflowRun, 9, async () => ({
      status: 'completed',
      resultSummary: 'Persisted deterministic and AI stage outcomes to workflow history.',
    }));

    // Stage 11: Generate clear decision explanation
    await runStage(workflowRun, 10, async () => ({
      status: 'completed',
      resultSummary: decision.decisionExplanation,
    }));

    // Stage 12: Generate vendor follow-up message
    await runStage(workflowRun, 11, async () => ({
      status: decision.followUpMessage ? 'completed' : 'skipped',
      resultSummary: decision.followUpMessage
        ? 'Generated vendor follow-up message for missing or flagged items.'
        : 'No follow-up message required because all verification checks passed.',
    }));

    // Stage 13: Publish final onboarding result
    await runStage(workflowRun, 12, async () => ({
      status: 'completed',
      resultSummary: `Onboarding workflow finished with final status: ${decision.status.toUpperCase()}.`,
    }));

    workflowRun.status = 'completed';
    workflowRun.currentStage = WORKFLOW_STAGE_NAMES[12];
    workflowRun.completedAt = new Date();
    workflowRun.outputSummary = {
      status: decision.status,
      riskLevel: decision.riskLevel,
      hardFailures: decision.hardFailures,
      aiAvailable: aiResult.available,
    };
    await workflowRun.save();

    await recordAuditLog({
      userId,
      vendorId: vendor._id,
      action: 'WORKFLOW_COMPLETED',
      description: `Onboarding workflow completed with status ${decision.status.toUpperCase()} (risk: ${decision.riskLevel})`,
      metadata: {
        workflowRunId: workflowRun._id.toString(),
        status: decision.status,
        riskLevel: decision.riskLevel,
        aiAvailable: aiResult.available,
      },
    });

    return {
      vendor: serializeVendor(vendor, { includeSensitive: true }),
      workflowRun: serializeWorkflowRun(workflowRun),
    };
  } catch (err) {
    workflowRun.status = 'failed';
    workflowRun.completedAt = new Date();
    workflowRun.errorMessage = err.message || 'Workflow execution failed';
    await workflowRun.save();

    await recordAuditLog({
      userId,
      vendorId: vendor._id,
      action: 'WORKFLOW_FAILED',
      description: `Onboarding workflow failed: ${workflowRun.errorMessage}`,
      metadata: { workflowRunId: workflowRun._id.toString() },
    });

    throw err;
  }
}

export async function listWorkflowRuns(userId, { vendorId, limit = 25 } = {}) {
  const filter = { userId };
  if (vendorId) {
    await findOwnedVendorOrFail(vendorId, userId);
    filter.vendorId = vendorId;
  }

  const runs = await WorkflowRun.find(filter)
    .sort({ startedAt: -1 })
    .limit(Math.min(limit, 100))
    .populate('vendorId', 'companyName country status riskLevel')
    .lean();

  return runs.map((run) => ({
    id: run._id.toString(),
    userId: run.userId.toString(),
    vendorId: run.vendorId?._id ? run.vendorId._id.toString() : run.vendorId.toString(),
    vendor: run.vendorId?._id
      ? {
          id: run.vendorId._id.toString(),
          companyName: run.vendorId.companyName,
          country: run.vendorId.country,
          status: run.vendorId.status,
          riskLevel: run.vendorId.riskLevel,
        }
      : null,
    status: run.status,
    currentStage: run.currentStage,
    stagesCount: run.stages?.length || 0,
    outputSummary: run.outputSummary,
    startedAt: run.startedAt,
    completedAt: run.completedAt,
    errorMessage: run.errorMessage,
  }));
}

export async function getWorkflowRunById(userId, runId) {
  const run = await findOwnedWorkflowRunOrFail(runId, userId);
  const vendor = await Vendor.findOne({ _id: run.vendorId, userId })
    .select('companyName country status riskLevel')
    .lean();

  return {
    ...serializeWorkflowRun(run),
    vendor: vendor
      ? {
          id: vendor._id.toString(),
          companyName: vendor.companyName,
          country: vendor.country,
          status: vendor.status,
          riskLevel: vendor.riskLevel,
        }
      : null,
  };
}
