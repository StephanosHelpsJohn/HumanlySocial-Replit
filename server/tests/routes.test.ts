import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { storage } from '../storage';

// Since node:test mock.module is unreliable and we want to test our isolated routing logic,
// we extract the specific handler function and mount it directly onto our test app instance.
import { getChatsHandler } from '../routes';

const app = express();
app.use(express.json());

const isAuthenticated = (req: any, res: any, next: any) => {
  req.user = { claims: { sub: 'test-user-id' } };
  next();
};

app.get('/api/chats/:orgId', isAuthenticated, getChatsHandler);

describe('GET /api/chats/:orgId', () => {
  const mockOrgId = 'test-org-id';
  const mockUserId = 'test-user-id';

  beforeEach(() => {
    mock.restoreAll();
  });

  test('should return 403 if user does not belong to the organization', async () => {
    mock.method(storage, 'getUserOrganization', async () => undefined);

    const response = await request(app).get(`/api/chats/${mockOrgId}`);

    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { message: 'Access denied' });
  });

  test('should return chats if user belongs to the organization', async () => {
    mock.method(storage, 'getUserOrganization', async () => ({
      userId: mockUserId,
      organizationId: mockOrgId,
      role: 'member'
    }));

    const mockChats = [
      {
        id: 'chat-1',
        organizationId: mockOrgId,
        type: 'direct',
        name: 'Chat 1',
        createdBy: mockUserId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'chat-2',
        organizationId: mockOrgId,
        type: 'group',
        name: 'Chat 2',
        createdBy: mockUserId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    mock.method(storage, 'getUserChats', async () => mockChats);

    const response = await request(app).get(`/api/chats/${mockOrgId}`);

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, mockChats);
  });

  test('should return 500 if storage throws an error', async () => {
    mock.method(storage, 'getUserOrganization', async () => {
      throw new Error('Database error');
    });

    const response = await request(app).get(`/api/chats/${mockOrgId}`);

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, { message: 'Failed to fetch chats' });
  });
});
