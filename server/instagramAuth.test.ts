import { describe, it, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import express from 'express';

// Setup env vars before importing anything
process.env.DATABASE_URL = 'postgres://user:pass@localhost:5432/db';
process.env.INSTAGRAM_CLIENT_ID = 'test-client-id';
process.env.INSTAGRAM_CLIENT_SECRET = 'test-client-secret';

import { setupInstagramAuth } from './instagramAuth';
import { storage } from './storage';

describe('DELETE /api/auth/instagram/:accountId', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    app.use(express.json());

    // Mock user authentication middleware
    app.use((req: any, res, next) => {
      const auth = req.headers.authorization;
      if (auth === 'Bearer valid-token') {
         req.isAuthenticated = () => true;
         req.user = { claims: { sub: 'user-123' } };
      } else if (auth === 'Bearer valid-token-no-sub') {
         req.isAuthenticated = () => true;
         req.user = { claims: {} };
      } else {
         req.isAuthenticated = () => false;
      }
      next();
    });

    await setupInstagramAuth(app);
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it('should return 401 if user is not authenticated', async () => {
    const res = await request(app).delete('/api/auth/instagram/acc-123');
    assert.strictEqual(res.status, 401);
    assert.deepStrictEqual(res.body, { error: 'Unauthorized' });
  });

  it('should return 401 if user does not have sub claim', async () => {
    const res = await request(app)
      .delete('/api/auth/instagram/acc-123')
      .set('Authorization', 'Bearer valid-token-no-sub');

    assert.strictEqual(res.status, 401);
    assert.deepStrictEqual(res.body, { error: 'Unauthorized' });
  });

  it('should return 404 if account not found', async () => {
     mock.method(storage, 'getInstagramAccount', async () => undefined);

     const res = await request(app)
      .delete('/api/auth/instagram/acc-123')
      .set('Authorization', 'Bearer valid-token');

     assert.strictEqual(res.status, 404);
     assert.deepStrictEqual(res.body, { error: 'Account not found' });
  });

  it('should return 403 if user lacks organization access', async () => {
     mock.method(storage, 'getInstagramAccount', async () => ({
        id: 'acc-123',
        organizationId: 'org-456'
     }));
     mock.method(storage, 'getUserOrganization', async () => undefined);

     const res = await request(app)
      .delete('/api/auth/instagram/acc-123')
      .set('Authorization', 'Bearer valid-token');

     assert.strictEqual(res.status, 403);
     assert.deepStrictEqual(res.body, { error: 'Access denied' });
  });

  it('should successfully deactivate account', async () => {
     mock.method(storage, 'getInstagramAccount', async () => ({
        id: 'acc-123',
        organizationId: 'org-456'
     }));
     mock.method(storage, 'getUserOrganization', async () => ({
        id: 'uo-789',
        userId: 'user-123',
        organizationId: 'org-456',
        role: 'admin'
     }));

     let updateCalledWith = null;
     mock.method(storage, 'updateInstagramAccount', async (id, data) => {
         updateCalledWith = { id, data };
         return { ...data, id };
     });

     const res = await request(app)
      .delete('/api/auth/instagram/acc-123')
      .set('Authorization', 'Bearer valid-token');

     assert.strictEqual(res.status, 200);
     assert.deepStrictEqual(res.body, { success: true });

     assert.deepStrictEqual(updateCalledWith, {
         id: 'acc-123',
         data: { isActive: false }
     });
  });

  it('should handle internal server errors', async () => {
     // Suppress console.error for this specific test
     const originalConsoleError = console.error;
     console.error = () => {};

     mock.method(storage, 'getInstagramAccount', async () => {
         throw new Error('Database Error');
     });

     const res = await request(app)
      .delete('/api/auth/instagram/acc-123')
      .set('Authorization', 'Bearer valid-token');

     assert.strictEqual(res.status, 500);
     assert.deepStrictEqual(res.body, { error: 'Failed to disconnect account' });

     console.error = originalConsoleError;
  });
});
