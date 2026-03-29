import { test, mock } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import express from 'express';
import nock from 'nock';

process.env.REPLIT_DOMAINS = 'test.replit.app';
process.env.REPL_ID = 'test-id';
process.env.SESSION_SECRET = 'test-secret';
process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test';
process.env.ISSUER_URL = 'https://test.replit.com/oidc';
process.env.NEON_SERVERLESS_NO_WSS = '1';

nock('https://test.replit.com')
  .persist()
  .get('/oidc/.well-known/openid-configuration')
  .reply(200, {
    issuer: 'https://test.replit.com/oidc',
    authorization_endpoint: 'https://test.replit.com/oidc/auth',
    token_endpoint: 'https://test.replit.com/oidc/token',
    jwks_uri: 'https://test.replit.com/oidc/jwks',
  });

import { registerRoutes } from '../routes.js';
import { db } from '../db.js';
import { storage } from '../storage.js';

test('GET /api/auth/user integration test', async (t) => {
  const app = express();
  app.use(express.json());

  let mockUser: any = { claims: { sub: 'user-1' } };
  let isAuthMock = true;

  // Use a proxy middleware to bypass passport authentication
  app.use('*', (req: any, res, next) => {
    Object.defineProperty(req, 'isAuthenticated', {
        get: () => () => isAuthMock,
        configurable: true
    });
    Object.defineProperty(req, 'user', {
        get: () => {
            return isAuthMock ? {
                ...mockUser,
                expires_at: Math.floor(Date.now() / 1000) + 3600
            } : undefined;
        },
        configurable: true
    });
    next();
  });

  // Mock states
  let storageUsers: Record<string, any> = {};
  let storageUserOrgs: Record<string, any[]> = {};
  let storageOrgs: Record<string, any> = {};

  // Initialize DB query mock structure to intercept Drizzle ORM queries
  if (!(db as any).query) {
    (db as any).query = {};
  }
  if (!(db as any).query.userOrganizations) {
    (db as any).query.userOrganizations = { findFirst: async () => {} };
  }

  // Directly mock the exact Drizzle ORM syntax requested: `await db.query.userOrganizations.findFirst(...)`
  mock.method((db as any).query.userOrganizations, 'findFirst', async (args: any) => {
     return (storageUserOrgs[mockUser.claims.sub] || [])[0];
  });

  // We ALSO mock the storage methods since they are heavily used inside `registerRoutes` setup
  mock.method(storage, 'getUser', async (id: string) => storageUsers[id] || undefined);
  mock.method(storage, 'getUserOrganizations', async (id: string) => storageUserOrgs[id] || []);
  mock.method(storage, 'getAllOrganizations', async () => Object.values(storageOrgs));
  mock.method(storage, 'createOrganization', async (org: any) => {
    const newOrg = { id: `org-${Date.now()}`, ...org };
    storageOrgs[newOrg.id] = newOrg;
    return newOrg;
  });
  mock.method(storage, 'getUserOrganization', async (userId: string, orgId: string) => {
    return (storageUserOrgs[userId] || []).find(uo => uo.organizationId === orgId);
  });
  mock.method(storage, 'createUserOrganization', async (userOrg: any) => {
    if (!storageUserOrgs[userOrg.userId]) storageUserOrgs[userOrg.userId] = [];
    storageUserOrgs[userOrg.userId].push(userOrg);
    return userOrg;
  });
  mock.method(storage, 'getOrganization', async (id: string) => storageOrgs[id]);

  try {
    await registerRoutes(app);
  } catch (e) {
    console.error("registerRoutes failed initialization:", e);
    throw e;
  }

  t.afterEach(() => {
    storageUsers = {};
    storageUserOrgs = {};
    storageOrgs = {};
    isAuthMock = true;
  });

  await t.test('returns 404 when user is not found', async () => {
    mockUser = { claims: { sub: 'non-existent' } };

    const response = await request(app).get('/api/auth/user');

    assert.strictEqual(response.status, 404);
    assert.deepStrictEqual(response.body, { message: 'User not found' });
  });

  await t.test('creates default organization when user has none', async () => {
    mockUser = { claims: { sub: 'user-2' } };
    storageUsers['user-2'] = { id: 'user-2', name: 'Test User' };
    storageUserOrgs['user-2'] = [];

    const response = await request(app).get('/api/auth/user');

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.name, 'Test User');
    assert.strictEqual(response.body.organizations.length, 1);
    assert.strictEqual(response.body.organizations[0].slug, 'org-user-2');
  });

  await t.test('returns existing organizations when user has them', async () => {
    mockUser = { claims: { sub: 'user-3' } };
    storageUsers['user-3'] = { id: 'user-3', name: 'Existing User' };

    const existingOrgId = 'org-123';
    storageOrgs[existingOrgId] = { id: existingOrgId, name: 'Existing Org', slug: 'existing-org' };
    storageUserOrgs['user-3'] = [
      { userId: 'user-3', organizationId: existingOrgId, role: 'contributor' }
    ];

    const response = await request(app).get('/api/auth/user');

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.name, 'Existing User');
    assert.strictEqual(response.body.organizations.length, 1);
    assert.strictEqual(response.body.organizations[0].name, 'Existing Org');
  });
});
