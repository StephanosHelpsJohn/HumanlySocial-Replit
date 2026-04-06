import './setupEnv.ts';
import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import express from 'express';
import { getUsersHandler } from './routes.ts';
import { storage } from './storage.ts';

describe('Users Route Handler - /api/users', () => {
  let app: express.Express;

  beforeEach(() => {
    app = express();
    // Simulate authentication and route
    app.get('/api/users', (req, res, next) => {
      // Simulate isAuthenticated middleware passing
      next();
    }, getUsersHandler);
  });

  it('should return 500 when storage.getUsers throws an error', async () => {
    // Mock the storage layer to throw an error
    mock.method(storage, 'getUsers', async () => {
      throw new Error('Database connection failed');
    });

    const response = await request(app)
      .get('/api/users')
      .expect(500);

    assert.strictEqual(response.body.message, 'Internal server error');

    // Clean up mock
    mock.restoreAll();
  });

  it('should return 200 with all users on success', async () => {
    const mockUsers = [
      { id: '1', email: 'test@example.com' },
      { id: '2', email: 'test2@example.com' }
    ];

    mock.method(storage, 'getUsers', async () => mockUsers);

    const response = await request(app)
      .get('/api/users')
      .expect(200);

    assert.deepStrictEqual(response.body, mockUsers);

    // Clean up mock
    mock.restoreAll();
  });
});
