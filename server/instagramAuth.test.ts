import { test, describe, beforeEach, mock } from 'node:test';
import assert from 'node:assert';
import supertest from 'supertest';
import express from 'express';
import { setupInstagramAuth } from './instagramAuth.ts';
import { storage } from './storage.ts';

// We need to set up INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET
// so that setupInstagramAuth doesn't early return.
process.env.INSTAGRAM_CLIENT_ID = 'test-client-id';
process.env.INSTAGRAM_CLIENT_SECRET = 'test-client-secret';
process.env.DATABASE_URL = 'postgres://test:test@localhost/test'; // Fake db connection url to avoid db setup error

// Create a mock Express application
const app = express();
app.use(express.json());

// Add middleware to simulate an authenticated user via headers
app.use((req: any, res, next) => {
  const userId = req.headers['x-user-id'];
  if (userId) {
    req.user = { claims: { sub: userId } };
  } else {
    req.user = undefined; // explicitly set to undefined
  }

  // Define isAuthenticated() for the middleware
  req.isAuthenticated = () => {
    return !!req.user;
  };

  next();
});

// Setup the routes
// setupInstagramAuth is async, we should await it
await setupInstagramAuth(app);

describe('DELETE /api/auth/instagram/:accountId', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  test('should return 401 if user is unauthenticated', async () => {
    // Need to set req.user to undefined explicitly for this route in middleware?
    // In our test app, if 'x-user-id' is missing, req.user is undefined.
    const response = await supertest(app)
      .delete('/api/auth/instagram/account123');

    assert.strictEqual(response.status, 401);
    assert.deepStrictEqual(response.body, { error: 'Unauthorized' });
  });

  test('should return 404 if account is not found', async () => {
    mock.method(storage, 'getInstagramAccount', async () => undefined);

    const response = await supertest(app)
      .delete('/api/auth/instagram/account123')
      .set('x-user-id', 'user123');

    assert.strictEqual(response.status, 404);
    assert.deepStrictEqual(response.body, { error: 'Account not found' });
  });

  test('should return 403 if user lacks access to the organization', async () => {
    mock.method(storage, 'getInstagramAccount', async () => ({
      id: 'account123',
      organizationId: 'org123',
      igUserId: 'ig123',
      username: 'testuser',
      accessToken: 'token',
      tokenExpiresAt: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }));

    mock.method(storage, 'getUserOrganization', async () => undefined);

    const response = await supertest(app)
      .delete('/api/auth/instagram/account123')
      .set('x-user-id', 'user123');

    assert.strictEqual(response.status, 403);
    assert.deepStrictEqual(response.body, { error: 'Access denied' });
  });

  test('should successfully deactivate account and return 200', async () => {
    mock.method(storage, 'getInstagramAccount', async () => ({
      id: 'account123',
      organizationId: 'org123',
      igUserId: 'ig123',
      username: 'testuser',
      accessToken: 'token',
      tokenExpiresAt: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }));

    mock.method(storage, 'getUserOrganization', async () => ({
      id: 'userOrg123',
      userId: 'user123',
      organizationId: 'org123',
      role: 'admin',
      createdAt: new Date(),
      updatedAt: new Date()
    }));

    const updateMock = mock.method(storage, 'updateInstagramAccount', async () => ({
      id: 'account123',
      organizationId: 'org123',
      igUserId: 'ig123',
      username: 'testuser',
      accessToken: 'token',
      tokenExpiresAt: new Date(),
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date()
    }));

    const response = await supertest(app)
      .delete('/api/auth/instagram/account123')
      .set('x-user-id', 'user123');

    assert.strictEqual(response.status, 200);
    assert.deepStrictEqual(response.body, { success: true });

    assert.strictEqual(updateMock.mock.calls.length, 1);
    assert.deepStrictEqual(updateMock.mock.calls[0].arguments, ['account123', { isActive: false }]);
  });

  test('should return 500 on server error', async () => {
    mock.method(storage, 'getInstagramAccount', async () => {
      throw new Error('Database connection failed');
    });

    const response = await supertest(app)
      .delete('/api/auth/instagram/account123')
      .set('x-user-id', 'user123');

    assert.strictEqual(response.status, 500);
    assert.deepStrictEqual(response.body, { error: 'Failed to disconnect account' });
  });
});
