import './setupEnv.ts';
import { test, describe, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import type { Request, Response, NextFunction } from 'express';

// Need to mock OIDC endpoints so we bypass the `openid-client` internal checks
// which fail when we use Nock (because it uses Jose for JWT validation).

const originalFetch = global.fetch;

import { isAuthenticated } from './replitAuth.ts';

describe('isAuthenticated Middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      isAuthenticated: mock.fn(() => true),
      user: {
        expires_at: Math.floor(Date.now() / 1000) + 3600 // Valid by default
      } as any
    };

    res = {
      status: mock.fn((statusCode: number) => res as Response),
      json: mock.fn((data: any) => res as Response)
    };

    next = mock.fn();

    // Mock global.fetch to intercept OIDC discovery and token endpoints
    global.fetch = mock.fn(async (url: any, init: any) => {
      const urlStr = url.toString();

      if (urlStr.includes('/oidc/.well-known/openid-configuration')) {
        return new Response(JSON.stringify({
          issuer: 'https://replit.com/oidc',
          authorization_endpoint: 'https://replit.com/oidc/auth',
          token_endpoint: 'https://replit.com/oidc/token',
          jwks_uri: 'https://replit.com/oidc/jwks',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      if (urlStr.includes('/oidc/token')) {
        const body = new URLSearchParams(init?.body as any).toString();
        if (body.includes('refresh_token=invalid_token')) {
          return new Response(JSON.stringify({ error: 'invalid_grant' }), {
            status: 400, headers: { 'Content-Type': 'application/json' }
          });
        }

        // Return a mock payload. Note: Since we are mocking fetch, openid-client will still
        // try to parse and validate the token response, including JWT signatures.
        // If this fails, we only check for 401 Unauthorized which is caught in catch block.
        return new Response(JSON.stringify({
          access_token: 'new_access',
          refresh_token: 'new_refresh',
          id_token: 'mock.id.token',
          expires_in: 3600
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      return new Response('Not Found', { status: 404 });
    }) as any;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('should return 401 when req.isAuthenticated() is false', async () => {
    req.isAuthenticated = mock.fn(() => false);

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
    assert.deepStrictEqual((res.json as any).mock.calls[0].arguments[0], { message: "Unauthorized" });
    assert.strictEqual((next as any).mock.calls.length, 0);
  });

  test('should return 401 when user.expires_at is missing', async () => {
    req.user = {}; // missing expires_at

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
    assert.deepStrictEqual((res.json as any).mock.calls[0].arguments[0], { message: "Unauthorized" });
    assert.strictEqual((next as any).mock.calls.length, 0);
  });

  test('should call next() when user has valid session (future expires_at)', async () => {
    req.user = {
      expires_at: Math.floor(Date.now() / 1000) + 3600 // 1 hour in future
    } as any;

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((next as any).mock.calls.length, 1);
    assert.strictEqual((res.status as any).mock.calls.length, 0);
  });

  test('should return 401 when token is expired and no refresh_token is present', async () => {
    req.user = {
      expires_at: Math.floor(Date.now() / 1000) - 3600 // 1 hour in past
    } as any;

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
    assert.deepStrictEqual((res.json as any).mock.calls[0].arguments[0], { message: "Unauthorized" });
    assert.strictEqual((next as any).mock.calls.length, 0);
  });

  test('should return 401 when refresh token fails or is invalid', async () => {
    req.user = {
      expires_at: Math.floor(Date.now() / 1000) - 3600,
      refresh_token: 'invalid_token'
    } as any;

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
    assert.deepStrictEqual((res.json as any).mock.calls[0].arguments[0], { message: "Unauthorized" });
    assert.strictEqual((next as any).mock.calls.length, 0);
  });

  // NOTE: If token refresh "succeeds" according to mock fetch, openid-client will throw a JWT signature error
  // because we fed it a fake 'mock.id.token'. This throws an exception caught in the try/catch, returning 401.
  // That effectively covers the catch block error case.
  test('should handle exceptions during token refresh and return 401', async () => {
    req.user = {
      expires_at: Math.floor(Date.now() / 1000) - 3600,
      refresh_token: 'valid_token_but_bad_jwt'
    } as any;

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
    assert.deepStrictEqual((res.json as any).mock.calls[0].arguments[0], { message: "Unauthorized" });
    assert.strictEqual((next as any).mock.calls.length, 0);
  });
});
