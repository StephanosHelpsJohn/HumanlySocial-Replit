import "./setupEnv.ts";
import { describe, it, beforeEach, mock, afterEach } from "node:test";
import assert from "node:assert";
import type { Request, Response } from "express";
import * as client from "openid-client";
import { isAuthenticated, getSession } from "../replitAuth.ts";

describe("replitAuth - getSession", () => {
  it("should return null if x-replit-user-name header is missing", () => {
    const mockReq = {
      headers: {},
    } as unknown as Request;

    const session = getSession(mockReq);
    assert.strictEqual(session, null);
  });

  it("should return ReplitUser with empty roles if x-replit-user-teams header is missing", () => {
    const mockReq = {
      headers: {
        "x-replit-user-name": "testuser",
      },
    } as unknown as Request;

    const session = getSession(mockReq);
    assert.deepStrictEqual(session, {
      username: "testuser",
      roles: [],
    });
  });

  it("should return ReplitUser with parsed roles if x-replit-user-teams header is present", () => {
    const mockReq = {
      headers: {
        "x-replit-user-name": "testuser",
        "x-replit-user-teams": "admin,moderator",
      },
    } as unknown as Request;

    const session = getSession(mockReq);
    assert.deepStrictEqual(session, {
      username: "testuser",
      roles: ["admin", "moderator"],
    });
  });
});

describe("replitAuth - isAuthenticated middleware", () => {
  let mockReq: Partial<Request> & { isAuthenticated: () => boolean };
  let mockRes: Partial<Response>;
  let mockNext: ReturnType<typeof mock.fn>;
  let jsonMock: ReturnType<typeof mock.fn>;
  let statusMock: ReturnType<typeof mock.fn>;

  beforeEach(() => {
    mock.restoreAll();

    jsonMock = mock.fn();
    statusMock = mock.fn(() => ({ json: jsonMock }));

    mockReq = {
      isAuthenticated: mock.fn(() => true),
      user: {},
    };

    mockRes = {
      status: statusMock as unknown as Response["status"],
    };

    mockNext = mock.fn();

    // Set necessary environment variables for replitAuth
    process.env.REPLIT_DOMAINS = "test.replit.app";
    process.env.REPL_ID = "test-repl-id";
  });

  it("should return 401 if user is not authenticated", async () => {
    mockReq.isAuthenticated = mock.fn(() => false);

    await isAuthenticated(mockReq as Request, mockRes as Response, mockNext);

    assert.strictEqual(statusMock.mock.calls.length, 1);
    assert.strictEqual(statusMock.mock.calls[0].arguments[0], 401);
    assert.strictEqual(jsonMock.mock.calls.length, 1);
    assert.deepStrictEqual(jsonMock.mock.calls[0].arguments[0], { message: "Unauthorized" });
    assert.strictEqual(mockNext.mock.calls.length, 0);
  });

  it("should return 401 if user.expires_at is missing", async () => {
    mockReq.user = {}; // missing expires_at

    await isAuthenticated(mockReq as Request, mockRes as Response, mockNext);

    assert.strictEqual(statusMock.mock.calls.length, 1);
    assert.strictEqual(statusMock.mock.calls[0].arguments[0], 401);
    assert.strictEqual(mockNext.mock.calls.length, 0);
  });

  it("should call next() if token is unexpired", async () => {
    const now = Math.floor(Date.now() / 1000);
    mockReq.user = { expires_at: now + 3600 }; // 1 hour in the future

    await isAuthenticated(mockReq as Request, mockRes as Response, mockNext);

    assert.strictEqual(statusMock.mock.calls.length, 0);
    assert.strictEqual(mockNext.mock.calls.length, 1);
  });

  it("should return 401 if token is expired and no refresh_token is present", async () => {
    const now = Math.floor(Date.now() / 1000);
    mockReq.user = { expires_at: now - 3600 }; // expired 1 hour ago

    await isAuthenticated(mockReq as Request, mockRes as Response, mockNext);

    assert.strictEqual(statusMock.mock.calls.length, 1);
    assert.strictEqual(statusMock.mock.calls[0].arguments[0], 401);
    assert.strictEqual(mockNext.mock.calls.length, 0);
  });

  it("should successfully refresh token and call next() if refresh token is valid", async () => {
    const now = Math.floor(Date.now() / 1000);
    mockReq.user = {
      expires_at: now - 3600, // Expired
      refresh_token: "valid-refresh-token"
    };

    // Mock global fetch instead to mock OIDC client since ESM imports are read-only
    const originalFetch = global.fetch;
    mock.method(global, "fetch", async (url: string | URL | globalThis.Request, options?: RequestInit) => {
      const urlStr = url.toString();
      if (urlStr.includes(".well-known/openid-configuration")) {
        return new Response(JSON.stringify({
          issuer: "https://replit.com/oidc",
          token_endpoint: "https://replit.com/oidc/token"
        }), { status: 200 });
      }
      if (urlStr.includes("token")) {
        // Need claims inside id_token to populate user.claims() for openid-client
        const header = Buffer.from(JSON.stringify({ alg: "RS256" })).toString("base64url");
        const payload = Buffer.from(JSON.stringify({
          exp: now + 3600,
          sub: "user123",
          email: "test@example.com",
          iss: "https://replit.com/oidc",
          aud: "test-repl-id",
          iat: now
        })).toString("base64url");

        return new Response(JSON.stringify({
          access_token: "new-access-token",
          refresh_token: "new-refresh-token",
          token_type: "Bearer",
          id_token: header + "." + payload + ".signature"
        }), { status: 200 });
      }
      return originalFetch(url, options);
    });

    await isAuthenticated(mockReq as Request, mockRes as Response, mockNext);

    // Should update the session properly
    assert.strictEqual((mockReq.user as any).access_token, "new-access-token");
    assert.strictEqual((mockReq.user as any).refresh_token, "new-refresh-token");
    assert.strictEqual((mockReq.user as any).expires_at, now + 3600);

    // Should call next
    assert.strictEqual(statusMock.mock.calls.length, 0);
    assert.strictEqual(mockNext.mock.calls.length, 1);
  });

  it("should return 401 if token refresh grant fails", async () => {
    const now = Math.floor(Date.now() / 1000);
    mockReq.user = {
      expires_at: now - 3600, // Expired
      refresh_token: "invalid-refresh-token"
    };

    const originalFetch = global.fetch;
    mock.method(global, "fetch", async (url: string | URL | globalThis.Request, options?: RequestInit) => {
      const urlStr = url.toString();
      if (urlStr.includes(".well-known/openid-configuration")) {
        return new Response(JSON.stringify({
          issuer: "https://replit.com/oidc",
          token_endpoint: "https://replit.com/oidc/token"
        }), { status: 200 });
      }
      if (urlStr.includes("token")) {
        return new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 });
      }
      return originalFetch(url, options);
    });

    await isAuthenticated(mockReq as Request, mockRes as Response, mockNext);

    assert.strictEqual(statusMock.mock.calls.length, 1);
    assert.strictEqual(statusMock.mock.calls[0].arguments[0], 401);
    assert.strictEqual(mockNext.mock.calls.length, 0);
  });
});
