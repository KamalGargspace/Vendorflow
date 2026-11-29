import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import { OAuth2Client } from 'google-auth-library';
import { createApp } from '../src/app.js';

async function signInAs(app, { sub, email, name }) {
  vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValueOnce({
    getPayload: () => ({
      sub,
      email,
      email_verified: true,
      name,
    }),
  });

  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/google')
    .send({ idToken: `mock-google-id-token-for-${sub}-1234567890` });

  expect(res.status).toBe(200);
  return agent;
}

describe('User-Specific Data Isolation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prevents User B from accessing or modifying User A vendors, documents, workflow runs, and audit logs', async () => {
    const app = createApp();

    const userA = await signInAs(app, {
      sub: 'user-a-sub',
      email: 'alice@company.com',
      name: 'Alice',
    });
    const userB = await signInAs(app, {
      sub: 'user-b-sub',
      email: 'bob@company.com',
      name: 'Bob',
    });

    // User A creates a vendor
    const createRes = await userA.post('/api/vendors').send({
      companyName: 'Apex Precision Components Inc',
      country: 'US',
      registrationNumber: 'REG-US-7712',
      taxId: '12-3456789',
      contactName: 'Jane Doe',
      contactEmail: 'jane@apexprecision.com',
      bankAccountName: 'Apex Precision Components Inc',
      bankAccountNumber: '9876543210',
      bankName: 'Silicon Valley Commercial Bank',
    });
    expect(createRes.status).toBe(201);
    const vendorId = createRes.body.data.vendor.id;

    // User A uploads a valid PDF document (magic bytes %PDF-)
    const pdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    const uploadRes = await userA
      .post(`/api/vendors/${vendorId}/documents`)
      .field('documentType', 'tax_certificate')
      .attach('file', pdfBuffer, {
        filename: 'w9-tax.pdf',
        contentType: 'application/pdf',
      });
    expect(uploadRes.status).toBe(201);
    const documentId = uploadRes.body.data.document.id;

    // User A runs the onboarding workflow
    const processRes = await userA.post(`/api/vendors/${vendorId}/process`).send({});
    expect(processRes.status).toBe(200);
    const workflowRunId = processRes.body.data.workflowRun.id;

    // User B lists vendors -> must be empty
    const listB = await userB.get('/api/vendors');
    expect(listB.status).toBe(200);
    expect(listB.body.data.vendors).toHaveLength(0);

    // User B tries to read, update, delete, process, view docs, view audit logs, or view workflow run
    const getVendorB = await userB.get(`/api/vendors/${vendorId}`);
    expect(getVendorB.status).toBe(404);

    const patchVendorB = await userB
      .patch(`/api/vendors/${vendorId}`)
      .send({ companyName: 'Hijacked Corp' });
    expect(patchVendorB.status).toBe(404);

    const deleteVendorB = await userB.delete(`/api/vendors/${vendorId}`);
    expect(deleteVendorB.status).toBe(404);

    const listDocsB = await userB.get(`/api/vendors/${vendorId}/documents`);
    expect(listDocsB.status).toBe(404);

    const uploadDocB = await userB
      .post(`/api/vendors/${vendorId}/documents`)
      .field('documentType', 'tax_certificate')
      .attach('file', pdfBuffer, {
        filename: 'intruder.pdf',
        contentType: 'application/pdf',
      });
    expect(uploadDocB.status).toBe(404);

    const getDocB = await userB.get(`/api/documents/${documentId}`);
    expect(getDocB.status).toBe(404);

    const deleteDocB = await userB.delete(`/api/documents/${documentId}`);
    expect(deleteDocB.status).toBe(404);

    const processB = await userB.post(`/api/vendors/${vendorId}/process`).send({});
    expect(processB.status).toBe(404);

    const auditB = await userB.get(`/api/vendors/${vendorId}/audit-logs`);
    expect(auditB.status).toBe(404);

    const runsListB = await userB.get('/api/workflow-runs');
    expect(runsListB.status).toBe(200);
    expect(runsListB.body.data.workflowRuns).toHaveLength(0);

    const runDetailB = await userB.get(`/api/workflow-runs/${workflowRunId}`);
    expect(runDetailB.status).toBe(404);

    // Confirm User A's vendor and document are still intact
    const getVendorA = await userA.get(`/api/vendors/${vendorId}`);
    expect(getVendorA.status).toBe(200);
    expect(getVendorA.body.data.vendor.companyName).toBe('Apex Precision Components Inc');
  });
});
