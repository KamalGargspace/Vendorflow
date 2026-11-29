import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import { OAuth2Client } from 'google-auth-library';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

describe('Authentication & Protected Routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('verifies a valid Google ID token, creates the user, and sets an HTTP-only session cookie', async () => {
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-123456',
        email: 'buyer@acme.com',
        email_verified: true,
        name: 'Alice Buyer',
        picture: 'https://example.com/avatar.png',
      }),
    });

    const app = createApp();
    const res = await request(app)
      .post('/api/auth/google')
      .send({ idToken: 'valid-mock-google-id-token-string-12345' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('buyer@acme.com');
    expect(res.body.data.user.googleId).toBe('google-sub-123456');

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toContain('vendorflow_session=');
    expect(cookies[0]).toContain('HttpOnly');

    const dbUser = await User.findOne({ googleId: 'google-sub-123456' });
    expect(dbUser).not.toBeNull();
    expect(dbUser.name).toBe('Alice Buyer');
  });

  it('rejects an invalid Google ID token with 401', async () => {
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockRejectedValue(
      new Error('Wrong number of segments in token'),
    );

    const app = createApp();
    const res = await request(app)
      .post('/api/auth/google')
      .send({ idToken: 'invalid-mock-google-id-token-string-12345' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_GOOGLE_TOKEN');
  });

  it('rejects unauthenticated access to GET /api/auth/me', async () => {
    const app = createApp();
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('allows authenticated session on GET /api/auth/me and clears session on logout', async () => {
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-999',
        email: 'ops@vendorflow.io',
        email_verified: true,
        name: 'Ops Manager',
      }),
    });

    const app = createApp();
    const agent = request.agent(app);

    const loginRes = await agent
      .post('/api/auth/google')
      .send({ idToken: 'valid-mock-google-id-token-string-99999' });
    expect(loginRes.status).toBe(200);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('ops@vendorflow.io');

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);
  });
});
