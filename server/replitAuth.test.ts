import { describe, it, mock, beforeEach, afterEach } from "node:test";
import assert from "node:assert";
import { isAuthenticated } from "./replitAuth";
import type { Request, Response, NextFunction } from "express";

function createValidJwt(payload: any) {
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = "fake_signature";
  return `${header}.${body}.${signature}`;
}

describe("isAuthenticated middleware", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      isAuthenticated: () => true,
      user: {
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: "refresh123",
      }
    };

    res = {
      status: mock.fn((code: number) => res),
      json: mock.fn((data: any) => res),
    };

    next = mock.fn();

    mock.method(global, 'fetch', async (url: any) => {
      const urlStr = url.toString();
      if (urlStr.includes(".well-known/openid-configuration")) {
        return new Response(JSON.stringify({
          issuer: "https://replit.com/oidc",
          token_endpoint: "https://replit.com/oidc/token",
          jwks_uri: "https://replit.com/oidc/jwks",
          authorization_endpoint: "https://replit.com/oidc/auth",
        }));
      }
      if (urlStr.includes("token")) {
        const idToken = createValidJwt({
          iss: "https://replit.com/oidc",
          aud: process.env.REPL_ID || "test-client",
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 3600,
          sub: "user123"
        });

        return new Response(JSON.stringify({
          access_token: "new_access_token",
          refresh_token: "new_refresh_token",
          id_token: idToken,
          token_type: "Bearer",
          expires_in: 3600
        }));
      }
      return new Response(JSON.stringify({}));
    });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it("should return 401 if user is not authenticated", async () => {
    req.isAuthenticated = () => false;

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
    assert.deepStrictEqual((res.json as any).mock.calls[0].arguments[0], { message: "Unauthorized" });
  });

  it("should return 401 if user has no expires_at", async () => {
    req.user = {};

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
  });

  it("should call next() if token is not expired", async () => {
    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((next as any).mock.calls.length, 1);
  });

  it("should return 401 if token is expired and there is no refresh_token", async () => {
    (req.user as any).expires_at = Math.floor(Date.now() / 1000) - 3600;
    (req.user as any).refresh_token = undefined;

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
  });

  it("should refresh token and call next if token is expired and refresh token works", async () => {
    (req.user as any).expires_at = Math.floor(Date.now() / 1000) - 3600;

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((next as any).mock.calls.length, 1);
    assert.strictEqual((req.user as any).access_token, "new_access_token");
    assert.strictEqual((req.user as any).refresh_token, "new_refresh_token");
    assert.ok((req.user as any).expires_at > Math.floor(Date.now() / 1000));
  });

  it("should return 401 if token refresh fails", async () => {
    (req.user as any).expires_at = Math.floor(Date.now() / 1000) - 3600;

    mock.method(global, 'fetch', async () => {
      return new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 });
    });

    await isAuthenticated(req as Request, res as Response, next);

    assert.strictEqual((res.status as any).mock.calls[0].arguments[0], 401);
  });
});
