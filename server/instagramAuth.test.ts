import test from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';
import { setupInstagramAuth } from './instagramAuth.ts';
import { storage } from './storage.ts';

test('Instagram Auth Deletion', async (t) => {
  // Ensure required environment variables for setupInstagramAuth are present
  const originalClientId = process.env.INSTAGRAM_CLIENT_ID;
  const originalClientSecret = process.env.INSTAGRAM_CLIENT_SECRET;
  process.env.INSTAGRAM_CLIENT_ID = 'test-client-id';
  process.env.INSTAGRAM_CLIENT_SECRET = 'test-client-secret';

  const app = express();
  app.use(express.json());

  // Inject a mock req.user for testing purposes based on header
  app.use((req: any, res, next) => {
    const userId = req.headers['x-test-user-id'];
    if (userId) {
      req.user = {
        claims: { sub: userId }
      };
      // We also mock req.isAuthenticated() just in case it is needed by some other middleware,
      // though the route just checks req.user?.claims?.sub
      req.isAuthenticated = () => true;
    } else {
      req.isAuthenticated = () => false;
    }
    next();
  });

  // Apply the route setup
  await setupInstagramAuth(app);

  // Save the original methods
  const originalGetInstagramAccount = storage.getInstagramAccount;
  const originalGetUserOrganization = storage.getUserOrganization;
  const originalUpdateInstagramAccount = storage.updateInstagramAccount;

  t.afterEach(() => {
    // Restore the original methods after each test
    storage.getInstagramAccount = originalGetInstagramAccount;
    storage.getUserOrganization = originalGetUserOrganization;
    storage.updateInstagramAccount = originalUpdateInstagramAccount;
  });

  await t.test('returns 401 if unauthenticated', async () => {
    const res = await request(app)
      .delete('/api/auth/instagram/some-account-id');

    assert.strictEqual(res.status, 401);
    assert.deepStrictEqual(res.body, { error: 'Unauthorized' });
  });

  await t.test('returns 404 if account not found', async () => {
    storage.getInstagramAccount = async () => undefined;

    const res = await request(app)
      .delete('/api/auth/instagram/non-existent-id')
      .set('x-test-user-id', 'test-user-id');

    assert.strictEqual(res.status, 404);
    assert.deepStrictEqual(res.body, { error: 'Account not found' });
  });

  await t.test('returns 403 if user does not have access to the organization', async () => {
    storage.getInstagramAccount = async () => ({
      id: 'existing-id',
      organizationId: 'org-1',
      igUserId: 'ig-1',
      username: 'test_ig',
      accessToken: 'token',
      tokenExpiresAt: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    } as any);

    storage.getUserOrganization = async () => undefined;

    const res = await request(app)
      .delete('/api/auth/instagram/existing-id')
      .set('x-test-user-id', 'test-user-id');

    assert.strictEqual(res.status, 403);
    assert.deepStrictEqual(res.body, { error: 'Access denied' });
  });

  await t.test('returns 200 and deactivates the account on success', async () => {
    storage.getInstagramAccount = async () => ({
      id: 'existing-id',
      organizationId: 'org-1',
      igUserId: 'ig-1',
      username: 'test_ig',
      accessToken: 'token',
      tokenExpiresAt: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    } as any);

    storage.getUserOrganization = async () => ({
      id: 'user-org-1',
      userId: 'test-user-id',
      organizationId: 'org-1',
      role: 'admin',
      joinedAt: new Date()
    } as any);

    let updateCalledWithArgs: any[] = [];
    storage.updateInstagramAccount = async (...args) => {
      updateCalledWithArgs = args;
      return { ...args[1] } as any;
    };

    const res = await request(app)
      .delete('/api/auth/instagram/existing-id')
      .set('x-test-user-id', 'test-user-id');

    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, { success: true });

    // Check that updateInstagramAccount was called correctly
    assert.strictEqual(updateCalledWithArgs.length, 2);
    assert.strictEqual(updateCalledWithArgs[0], 'existing-id');
    assert.deepStrictEqual(updateCalledWithArgs[1], { isActive: false });
  });
});
