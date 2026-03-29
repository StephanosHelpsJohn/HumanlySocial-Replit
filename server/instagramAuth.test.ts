import './setupEnv.ts'; // Load env vars first before other imports are hoisted
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';

import { setupInstagramAuth } from './instagramAuth.ts';
import { storage } from './storage.ts';
import { db } from './db.ts';

test('Instagram account disconnection error handling', async (t) => {
  const app = express();

  // Middleware to mock authenticated user
  app.use((req: any, res, next) => {
    req.user = { claims: { sub: 'user123' } };
    next();
  });

  // Setup the routes
  await setupInstagramAuth(app);

  // Keep original methods to restore them later
  const originalGetInstagramAccount = storage.getInstagramAccount;
  const originalGetUserOrganization = storage.getUserOrganization;
  const originalDbDelete = db.delete;

  t.after(() => {
    storage.getInstagramAccount = originalGetInstagramAccount;
    storage.getUserOrganization = originalGetUserOrganization;
    db.delete = originalDbDelete;
  });

  await t.test('returns 500 when db.delete throws an error', async () => {
    // Mock storage methods to bypass initial checks
    storage.getInstagramAccount = async (id: string) => ({
      id,
      organizationId: 'org123',
      igUserId: 'ig123',
      username: 'testig',
      accessToken: 'token',
      tokenExpiresAt: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    } as any);

    storage.getUserOrganization = async (userId: string, orgId: string) => ({
      id: 'userorg123',
      userId,
      organizationId: orgId,
      role: 'admin',
      createdAt: new Date(),
      updatedAt: new Date()
    } as any);

    // Mock db.delete to throw an error
    db.delete = (() => ({
      where: () => Promise.reject(new Error('Database connection failed during delete'))
    })) as any;

    const response = await request(app)
      .delete('/api/auth/instagram/123')
      .expect('Content-Type', /json/)
      .expect(500);

    assert.equal(response.body.error, 'Failed to disconnect account');
  });
});
