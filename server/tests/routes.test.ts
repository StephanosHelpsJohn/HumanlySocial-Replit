import { test, describe, it, mock, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import express from 'express';

// Setup required environment variables before importing modules that depend on them
process.env.REPLIT_DOMAINS = 'test-domain';
process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test';
process.env.OPENAI_API_KEY = 'test-key';
process.env.REPL_ID = 'test-repl-id';
process.env.SESSION_SECRET = 'test-secret';
process.env.ISSUER_URL = 'https://test-issuer.com';

import { storage } from '../storage.ts';

// We want to mock fetch globally for setupAuth's OIDC discovery
const originalFetch = global.fetch;

import { registerRoutes } from '../routes.ts';

describe('GET /api/organizations/:id', () => {
  let app: express.Express;

  before(async () => {
    // Mock the global fetch to return dummy OIDC config
    global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      if (input.toString().includes('.well-known/openid-configuration')) {
        return new Response(JSON.stringify({
          issuer: 'https://test-issuer.com', // MUST match process.env.ISSUER_URL
          authorization_endpoint: 'https://test-issuer.com/auth',
          token_endpoint: 'https://test-issuer.com/token'
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response('{}', { status: 200 });
    };

    app = express();
    app.use(express.json());

    // Inject middleware to fake authentication state
    // `isAuthenticated` in `replitAuth.ts` uses `req.isAuthenticated()` and checks `req.user.expires_at`
    app.use((req: any, res, next) => {
      req.isAuthenticated = () => true;
      req.user = {
        claims: { sub: 'test-user-id' },
        expires_at: Math.floor(Date.now() / 1000) + 3600 // 1 hour in future
      };
      next();
    });

    // Mock storage methods to prevent hitting the real DB and to simulate logic
    mock.method(storage, 'getUserOrganizations', async () => []);
    mock.method(storage, 'getAllOrganizations', async () => []);
    mock.method(storage, 'getUser', async () => ({ id: 'test-user-id' }));
    mock.method(storage, 'upsertUser', async () => ({}));

    // Apply routes
    await registerRoutes(app);
  });

  after(() => {
    // Restore fetch and all mock trackers
    global.fetch = originalFetch;
    mock.restoreAll();
  });

  it('should return 403 when user has no access to the organization', async () => {
    // Mock getUserOrganization to return undefined (no access)
    const mockGetUserOrganization = mock.method(storage, 'getUserOrganization', async () => undefined);

    const response = await request(app)
      .get('/api/organizations/1')
      .expect(403);

    assert.strictEqual(response.body.message, 'Access denied');
    assert.strictEqual(mockGetUserOrganization.mock.calls.length, 1);
    // Even if id is parsed to int or kept as string, we check the exact argument passed to the storage
    // The current routes implementation parses it as a string
    assert.deepStrictEqual(mockGetUserOrganization.mock.calls[0].arguments, ['test-user-id', '1']);

    mockGetUserOrganization.mock.restore();
  });

  it('should return 404 when organization is not found', async () => {
    // Mock getUserOrganization to return a valid membership (has access)
    const mockGetUserOrganization = mock.method(storage, 'getUserOrganization', async () => ({
      userId: 'test-user-id',
      organizationId: '1',
      role: 'member'
    }));

    // Mock getOrganization to return undefined (not found)
    const mockGetOrganization = mock.method(storage, 'getOrganization', async () => undefined);

    const response = await request(app)
      .get('/api/organizations/1')
      .expect(404);

    assert.strictEqual(response.body.message, 'Organization not found');
    assert.strictEqual(mockGetUserOrganization.mock.calls.length, 1);
    assert.strictEqual(mockGetOrganization.mock.calls.length, 1);
    assert.deepStrictEqual(mockGetOrganization.mock.calls[0].arguments, ['1']);

    mockGetUserOrganization.mock.restore();
    mockGetOrganization.mock.restore();
  });

  it('should return 200 and the organization when successful', async () => {
    // Mock getUserOrganization to return a valid membership (has access)
    const mockGetUserOrganization = mock.method(storage, 'getUserOrganization', async () => ({
      userId: 'test-user-id',
      organizationId: '1',
      role: 'member'
    }));

    const expectedOrg = {
      id: '1',
      name: 'Test Organization',
      slug: 'test-org',
      settings: {},
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Mock getOrganization to return the valid organization
    const mockGetOrganization = mock.method(storage, 'getOrganization', async () => expectedOrg);

    const response = await request(app)
      .get('/api/organizations/1')
      .expect(200);

    // Date objects are serialized to strings in JSON
    assert.strictEqual(response.body.id, '1');
    assert.strictEqual(response.body.name, 'Test Organization');
    assert.strictEqual(response.body.slug, 'test-org');

    assert.strictEqual(mockGetUserOrganization.mock.calls.length, 1);
    assert.strictEqual(mockGetOrganization.mock.calls.length, 1);
    assert.deepStrictEqual(mockGetOrganization.mock.calls[0].arguments, ['1']);

    mockGetUserOrganization.mock.restore();
    mockGetOrganization.mock.restore();
  });
});
