import { describe, it, expect } from 'vitest';
import {
  analyzeVendorWithGemini,
  buildSanitizedPromptContext,
  parseAndValidateGeminiResponse,
} from '../src/services/gemini.service.js';

describe('Gemini Integration & Response Validation', () => {
  const sampleVendor = {
    companyName: 'Northstar Logistics LLC',
    country: 'US',
    registrationNumber: 'REG-99887766',
    taxId: '45-9876543',
    contactName: 'Samira Patel',
    contactEmail: 'samira@northstarlogistics.com',
    bankAccountName: 'Northstar Logistics LLC',
    bankAccountNumber: '009988776655',
    bankName: 'Chase Commercial',
  };

  const sampleValidation = {
    requiredFields: { passed: true, missingFields: [], invalidFields: [] },
    taxId: { passed: true, status: 'valid', message: 'Tax ID matches US EIN' },
    documents: { passed: true, missingDocuments: [] },
    bankNameMatch: { passed: true, status: 'matched', similarity: 1 },
    duplicateCheck: { isDuplicate: false, matches: [] },
  };

  it('redacts sensitive bank account numbers and full tax IDs from prompt context', () => {
    const context = buildSanitizedPromptContext({
      vendor: sampleVendor,
      documents: [
        {
          documentType: 'tax_certificate',
          mimeType: 'application/pdf',
          fileSize: 20480,
          originalName: 'w9.pdf',
        },
      ],
      validationResults: sampleValidation,
    });

    const serialized = JSON.stringify(context);
    expect(serialized).not.toContain('009988776655');
    expect(serialized).not.toContain('45-9876543');
    expect(serialized).not.toContain('REG-99887766');
    expect(context.vendorProfile.hasBankAccountNumber).toBe(true);
    expect(context.vendorProfile.taxIdMasked).toContain('543');
  });

  it('validates well-formed structured JSON output from Gemini', () => {
    const raw = JSON.stringify({
      riskLevel: 'low',
      findings: ['All deterministic checks passed'],
      missingInformation: [],
      recommendedAction: 'approve',
      explanation: 'Company identity, tax ID format, and banking details are consistent.',
      followUpMessage: '',
    });

    const parsed = parseAndValidateGeminiResponse(raw);
    expect(parsed.riskLevel).toBe('low');
    expect(parsed.recommendedAction).toBe('approve');
  });

  it('rejects malformed or schema-violating Gemini output', () => {
    expect(() =>
      parseAndValidateGeminiResponse(
        JSON.stringify({
          riskLevel: 'extreme',
          findings: [],
          recommendedAction: 'approve',
        }),
      ),
    ).toThrow();
  });

  it('handles missing API key gracefully without fabricating an AI response', async () => {
    const result = await analyzeVendorWithGemini({
      vendor: sampleVendor,
      documents: [],
      validationResults: sampleValidation,
    });

    expect(result.available).toBe(false);
    expect(result.status).toBe('unavailable');
    expect(result.analysis).toBeNull();
  });

  it('handles API errors, rate limits, and invalid JSON from Gemini client cleanly', async () => {
    const failingClient = {
      models: {
        generateContent: async () => {
          throw new Error('429 RESOURCE_EXHAUSTED');
        },
      },
    };

    const rateLimitRes = await analyzeVendorWithGemini({
      vendor: sampleVendor,
      documents: [],
      validationResults: sampleValidation,
      clientOverride: failingClient,
    });
    expect(rateLimitRes.available).toBe(false);
    expect(rateLimitRes.status).toBe('failed');
    expect(rateLimitRes.errorMessage).toContain('rate limit');

    const invalidJsonClient = {
      models: {
        generateContent: async () => ({ text: 'not valid json {{{' }),
      },
    };
    const invalidRes = await analyzeVendorWithGemini({
      vendor: sampleVendor,
      documents: [],
      validationResults: sampleValidation,
      clientOverride: invalidJsonClient,
    });
    expect(invalidRes.available).toBe(false);
    expect(invalidRes.status).toBe('failed');
    expect(invalidRes.analysis).toBeNull();

    const notFoundClient = {
      models: {
        generateContent: async () => {
          const err = new Error('404 NOT_FOUND: model no longer available');
          err.status = 404;
          throw err;
        },
      },
    };
    const notFoundRes = await analyzeVendorWithGemini({
      vendor: sampleVendor,
      documents: [],
      validationResults: sampleValidation,
      clientOverride: notFoundClient,
    });
    expect(notFoundRes.available).toBe(false);
    expect(notFoundRes.status).toBe('failed');
    expect(notFoundRes.errorMessage).toContain('not found');

    const unavailableClient = {
      models: {
        generateContent: async () => {
          const err = new Error('503 UNAVAILABLE: high demand');
          err.status = 503;
          throw err;
        },
      },
    };
    const unavailableRes = await analyzeVendorWithGemini({
      vendor: sampleVendor,
      documents: [],
      validationResults: sampleValidation,
      clientOverride: unavailableClient,
    });
    expect(unavailableRes.available).toBe(false);
    expect(unavailableRes.status).toBe('failed');
    expect(unavailableRes.errorMessage).toContain('All Gemini models failed');
    expect(unavailableRes.errorMessage).toContain('high demand');
  });

  it('falls back to secondary Gemini models when the primary model is unavailable', async () => {
    const attemptedModels = [];
    const fallbackClient = {
      models: {
        generateContent: async ({ model }) => {
          attemptedModels.push(model);
          if (model === 'gemini-3.5-flash') {
            const err = new Error('503 UNAVAILABLE: high demand');
            err.status = 503;
            throw err;
          }
          return {
            text: JSON.stringify({
              riskLevel: 'low',
              findings: ['All checks passed via fallback model'],
              missingInformation: [],
              recommendedAction: 'approve',
              explanation: 'Fallback Gemini model successfully reviewed sanitized vendor data.',
              followUpMessage: '',
            }),
          };
        },
      },
    };

    const res = await analyzeVendorWithGemini({
      vendor: sampleVendor,
      documents: [],
      validationResults: sampleValidation,
      clientOverride: fallbackClient,
    });

    expect(res.available).toBe(true);
    expect(res.status).toBe('completed');
    expect(attemptedModels).toEqual(['gemini-3.5-flash', 'gemini-3.5-flash-lite']);
    expect(res.model).toBe('gemini-3.5-flash-lite');
    expect(res.analysis.recommendedAction).toBe('approve');
  });

  it('does not retry fallback models on API key authentication errors', async () => {
    const attemptedModels = [];
    const authFailClient = {
      models: {
        generateContent: async ({ model }) => {
          attemptedModels.push(model);
          const err = new Error('403 PERMISSION_DENIED: API_KEY_INVALID');
          err.status = 403;
          throw err;
        },
      },
    };

    const res = await analyzeVendorWithGemini({
      vendor: sampleVendor,
      documents: [],
      validationResults: sampleValidation,
      clientOverride: authFailClient,
    });

    expect(res.available).toBe(false);
    expect(res.status).toBe('failed');
    expect(attemptedModels).toEqual(['gemini-3.5-flash']);
    expect(res.errorMessage).toContain('authentication failed');
  });
});
