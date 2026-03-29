import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import express from 'express';
import passport from 'passport';
import { setupInstagramAuth } from './instagramAuth.ts';

describe('Instagram Auth Route', () => {
  let app: express.Express;

  // Save original env vars
  const originalEnv = { ...process.env };

  beforeEach(() => {
    app = express();
    app.use(passport.initialize());
  });

  afterEach(() => {
    // Restore env vars
    process.env = { ...originalEnv };
  });

  describe('when Instagram OAuth is NOT configured', () => {
    beforeEach(async () => {
      delete process.env.INSTAGRAM_CLIENT_ID;
      delete process.env.INSTAGRAM_CLIENT_SECRET;

      await setupInstagramAuth(app);
    });

    test('GET /api/auth/instagram without organizationId should return 400', async () => {
      const response = await request(app).get('/api/auth/instagram');

      assert.strictEqual(response.status, 400);
      assert.deepStrictEqual(response.body, { error: 'Organization ID required' });
    });

    test('GET /api/auth/instagram with organizationId should redirect to setup page', async () => {
      const response = await request(app).get('/api/auth/instagram?organizationId=test-org-123');

      assert.strictEqual(response.status, 302);
      assert.strictEqual(response.header.location, '/instagram?setup=required&orgId=test-org-123');
    });
  });

  describe('when Instagram OAuth is configured', () => {
    beforeEach(async () => {
      process.env.INSTAGRAM_CLIENT_ID = 'test-client-id';
      process.env.INSTAGRAM_CLIENT_SECRET = 'test-client-secret';

      await setupInstagramAuth(app);
    });

    test('GET /api/auth/instagram without organizationId should return 400', async () => {
      const response = await request(app).get('/api/auth/instagram');

      assert.strictEqual(response.status, 400);
      assert.deepStrictEqual(response.body, { error: 'Organization ID required' });
    });

    test('GET /api/auth/instagram with organizationId should redirect to Instagram OAuth', async () => {
      const orgId = 'test-org-123';
      const response = await request(app).get(`/api/auth/instagram?organizationId=${orgId}`);

      // passport.authenticate will typically redirect (302) to the oauth provider
      assert.strictEqual(response.status, 302);

      // Ensure the redirect is pointing to instagram api oauth authorize endpoint
      const location = response.header.location;

      // Passport-Instagram Strategy defaults to this authorization URL:
      // https://api.instagram.com/oauth/authorize/
      assert.ok(location.startsWith('https://api.instagram.com/oauth/authorize'));

      // We also want to verify the state parameter is encoded properly
      // Note: Passport will generate a redirect URL containing a state parameter
      // The state we pass is JSON.stringify({ organizationId: orgId })
      // It will be URL encoded in the redirect URL
      const expectedState = encodeURIComponent(JSON.stringify({ organizationId: orgId }));
      assert.ok(location.includes(`state=${expectedState}`));
    });
  });
});
