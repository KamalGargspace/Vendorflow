import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import { OAuth2Client } from 'google-auth-library';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Vendor } from '../src/models/Vendor.js';
import { Document } from '../src/models/Document.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { executeVendorOnboardingWorkflow } from '../src/services/workflow.service.js';
import { evaluateOnboardingDecision } from '../src/services/decision.service.js';
import {
  validateBankNameMatch,
  validateRequiredDocuments,
  validateRequiredFields,
  validateTaxIdFormat,
} from '../src/services/validation.service.js';

async function createTestUser(suffix = '1') {
  return User.create({
    googleId: `google-sub-${suffix}`,
    name: `Buyer ${suffix}`,
    email: `buyer${suffix}@vendorflow.io`,
  });
}

describe('Validation Rules, Decision Engine & Workflow Execution', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces API required field validation on POST /api/vendors', async () => {
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValue({
      getPayload: () => ({
        sub: 'val-user-1',
        email: 'val@vendorflow.io',
        email_verified: true,
        name: 'Validator User',
      }),
    });

    const app = createApp();
    const agent = request.agent(app);
    await agent.post('/api/auth/google').send({ idToken: 'valid-token-string-1234567890' });

    const invalidRes = await agent.post('/api/vendors').send({
      companyName: '',
      country: 'U',
      contactEmail: 'not-an-email',
    });

    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('detects missing required fields and missing required documents -> status pending', async () => {
    const user = await createTestUser('missing');
    const vendor = await Vendor.create({
      userId: user._id,
      companyName: 'CloudScale Systems LLC',
      country: 'US',
      registrationNumber: '',
      taxId: '',
      contactName: 'Alex Kim',
      contactEmail: 'alex@cloudscale.io',
      bankAccountName: 'CloudScale Systems LLC',
      bankAccountNumber: '',
      bankName: '',
      requiredDocuments: ['tax_certificate', 'business_registration', 'bank_verification'],
    });

    const reqCheck = validateRequiredFields(vendor);
    expect(reqCheck.passed).toBe(false);
    expect(reqCheck.missingFields).toContain('Tax ID');
    expect(reqCheck.missingFields).toContain('Registration Number');

    const docCheck = validateRequiredDocuments(vendor, []);
    expect(docCheck.passed).toBe(false);
    expect(docCheck.missingDocuments).toHaveLength(3);

    const { vendor: updatedVendor, workflowRun } = await executeVendorOnboardingWorkflow({
      userId: user._id,
      vendorId: vendor._id.toString(),
    });

    expect(updatedVendor.status).toBe('pending');
    expect(updatedVendor.followUpMessage).toContain('Tax ID');
    expect(workflowRun.status).toBe('completed');
    expect(workflowRun.stages).toHaveLength(13);
    expect(workflowRun.stages[6].status).toBe('unavailable'); // Gemini key omitted in test env
  });

  it('detects company name and bank account name mismatch -> status pending & high risk', async () => {
    const user = await createTestUser('mismatch');
    const vendor = await Vendor.create({
      userId: user._id,
      companyName: 'Orion Robotics Inc',
      country: 'US',
      registrationNumber: 'REG-OR-101',
      taxId: '88-1234567',
      contactName: 'Maya Lin',
      contactEmail: 'maya@orionrobotics.com',
      bankAccountName: 'Totally Different Holdings LLC',
      bankAccountNumber: '1234567890',
      bankName: 'First Republic',
      requiredDocuments: ['tax_certificate'],
    });

    await Document.create({
      userId: user._id,
      vendorId: vendor._id,
      originalName: 'w9.pdf',
      mimeType: 'application/pdf',
      fileSize: 1024,
      storageProvider: 'local',
      storageKey: 'test/w9.pdf',
      documentType: 'tax_certificate',
    });

    const nameMatch = validateBankNameMatch(vendor.companyName, vendor.bankAccountName);
    expect(nameMatch.passed).toBe(false);

    const { vendor: updatedVendor } = await executeVendorOnboardingWorkflow({
      userId: user._id,
      vendorId: vendor._id.toString(),
    });

    expect(updatedVendor.status).toBe('pending');
    expect(updatedVendor.riskLevel).toBe('high');
    expect(updatedVendor.validationResults.bankNameMatch.passed).toBe(false);
  });

  it('detects duplicate vendor submissions and prevents automatic approval', async () => {
    const user = await createTestUser('dup');

    await Vendor.create({
      userId: user._id,
      companyName: 'Summit Cloud Services Inc',
      country: 'US',
      registrationNumber: 'REG-SUM-500',
      taxId: '33-7654321',
      contactName: 'Elena Vance',
      contactEmail: 'elena@summitcloud.com',
      bankAccountName: 'Summit Cloud Services Inc',
      bankAccountNumber: '5556667778',
      bankName: 'Mercury',
      status: 'approved',
    });

    const dupVendor = await Vendor.create({
      userId: user._id,
      companyName: 'Summit Cloud Services Inc',
      country: 'US',
      registrationNumber: 'REG-SUM-500',
      taxId: '33-7654321',
      contactName: 'Elena Vance',
      contactEmail: 'elena@summitcloud.com',
      bankAccountName: 'Summit Cloud Services Inc',
      bankAccountNumber: '5556667778',
      bankName: 'Mercury',
      requiredDocuments: ['tax_certificate'],
    });

    await Document.create({
      userId: user._id,
      vendorId: dupVendor._id,
      originalName: 'tax.pdf',
      mimeType: 'application/pdf',
      fileSize: 2048,
      storageProvider: 'local',
      storageKey: 'test/tax.pdf',
      documentType: 'tax_certificate',
    });

    const { vendor: updatedVendor } = await executeVendorOnboardingWorkflow({
      userId: user._id,
      vendorId: dupVendor._id.toString(),
    });

    expect(updatedVendor.validationResults.duplicateCheck.isDuplicate).toBe(true);
    expect(updatedVendor.status).toBe('pending');
    expect(updatedVendor.riskLevel).toBe('high');
  });

  it('approves a complete, valid vendor with matching bank name and required documents, even if Gemini suggests reject', async () => {
    const user = await createTestUser('normal');
    const vendor = await Vendor.create({
      userId: user._id,
      companyName: 'Helios CleanTech Pvt Ltd',
      country: 'IN',
      registrationNumber: 'CIN-U72900KA2021PTC145678',
      taxId: '29ABCDE1234F1Z5',
      contactName: 'Rohan Sharma',
      contactEmail: 'rohan@helioscleantech.in',
      bankAccountName: 'Helios CleanTech Private Limited',
      bankAccountNumber: '908070605040',
      bankName: 'HDFC Corporate Bank',
      requiredDocuments: ['tax_certificate', 'business_registration', 'bank_verification'],
    });

    for (const docType of ['tax_certificate', 'business_registration', 'bank_verification']) {
      await Document.create({
        userId: user._id,
        vendorId: vendor._id,
        originalName: `${docType}.pdf`,
        mimeType: 'application/pdf',
        fileSize: 4096,
        storageProvider: 'local',
        storageKey: `test/${docType}.pdf`,
        documentType: docType,
      });
    }

    const mockGeminiClient = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            riskLevel: 'high',
            findings: ['Hypothetical AI concern'],
            missingInformation: [],
            recommendedAction: 'reject',
            explanation: 'AI suggested rejecting, testing deterministic override protection.',
            followUpMessage: '',
          }),
        }),
      },
    };

    const { vendor: updatedVendor, workflowRun } = await executeVendorOnboardingWorkflow({
      userId: user._id,
      vendorId: vendor._id.toString(),
      geminiClientOverride: mockGeminiClient,
    });

    expect(updatedVendor.status).toBe('approved');
    expect(updatedVendor.aiAnalysis.available).toBe(true);
    expect(workflowRun.stages[6].status).toBe('completed');
    expect(workflowRun.status).toBe('completed');

    const logs = await AuditLog.find({ userId: user._id, vendorId: vendor._id });
    expect(logs.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects critical confirmed failures such as blacklisted dummy Tax ID', () => {
    const taxId = validateTaxIdFormat('US', '000000000');
    expect(taxId.passed).toBe(false);
    expect(taxId.isDummyOrBlacklisted).toBe(true);

    const decision = evaluateOnboardingDecision({
      vendor: { companyName: 'Test Co', bankAccountName: 'Test Co', contactName: 'Test' },
      validationResults: {
        requiredFields: { passed: true, missingFields: [], invalidFields: [], summary: 'ok' },
        taxId,
        documents: { passed: true, missingDocuments: [], summary: 'ok' },
        bankNameMatch: { passed: true, message: 'ok' },
        duplicateCheck: { isDuplicate: false, matches: [], summary: 'ok' },
      },
      aiResult: { available: false, errorMessage: 'No key' },
    });

    expect(decision.status).toBe('rejected');
    expect(decision.riskLevel).toBe('high');
    expect(decision.rejectionReason).toContain('blacklisted');
  });
});
