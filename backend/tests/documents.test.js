import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import { OAuth2Client } from 'google-auth-library';
import { createApp } from '../src/app.js';

async function authenticateAgent(app) {
  vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValueOnce({
    getPayload: () => ({
      sub: 'doc-test-user-sub',
      email: 'docs@vendorflow.io',
      email_verified: true,
      name: 'Document Tester',
    }),
  });

  const agent = request.agent(app);
  await agent.post('/api/auth/google').send({ idToken: 'valid-doc-test-google-token-12345' });
  return agent;
}

describe('Private Document Upload & Access Management', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uploads, lists, authorizes access, and deletes a valid PDF document', async () => {
    const app = createApp();
    const agent = await authenticateAgent(app);

    const vendorRes = await agent.post('/api/vendors').send({
      companyName: 'DocuSafe Partners LLC',
      country: 'US',
    });
    expect(vendorRes.status).toBe(201);
    const vendorId = vendorRes.body.data.vendor.id;

    const pdfBytes = Buffer.from('%PDF-1.7\n%Mock PDF Content\n%%EOF');
    const uploadRes = await agent
      .post(`/api/vendors/${vendorId}/documents`)
      .field('documentType', 'tax_certificate')
      .attach('file', pdfBytes, {
        filename: 'tax_cert.pdf',
        contentType: 'application/pdf',
      });

    expect(uploadRes.status).toBe(201);
    const docId = uploadRes.body.data.document.id;
    expect(uploadRes.body.data.document.storageProvider).toBe('local');

    const listRes = await agent.get(`/api/vendors/${vendorId}/documents`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.documents).toHaveLength(1);

    const accessRes = await agent.get(`/api/documents/${docId}`);
    expect(accessRes.status).toBe(200);
    expect(accessRes.body.data.accessUrl).toContain(`/api/documents/${docId}?download=1`);

    const downloadRes = await agent.get(`/api/documents/${docId}?download=1`);
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['content-type']).toContain('application/pdf');

    const deleteRes = await agent.delete(`/api/documents/${docId}`);
    expect(deleteRes.status).toBe(200);

    const afterDeleteList = await agent.get(`/api/vendors/${vendorId}/documents`);
    expect(afterDeleteList.body.data.documents).toHaveLength(0);
  });

  it('rejects unsupported MIME types and spoofed file signatures', async () => {
    const app = createApp();
    const agent = await authenticateAgent(app);

    const vendorRes = await agent.post('/api/vendors').send({
      companyName: 'Security Check Corp',
      country: 'US',
    });
    const vendorId = vendorRes.body.data.vendor.id;

    // Unsupported MIME type (.txt)
    const txtRes = await agent
      .post(`/api/vendors/${vendorId}/documents`)
      .field('documentType', 'other')
      .attach('file', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });
    expect(txtRes.status).toBe(400);
    expect(txtRes.body.error.code).toBe('INVALID_FILE_TYPE');

    // Spoofed MIME type (claims PDF, actually plain text)
    const spoofedRes = await agent
      .post(`/api/vendors/${vendorId}/documents`)
      .field('documentType', 'tax_certificate')
      .attach('file', Buffer.from('not really a pdf'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });
    expect(spoofedRes.status).toBe(400);
    expect(spoofedRes.body.error.code).toBe('INVALID_FILE_SIGNATURE');
  });
});
