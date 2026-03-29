import { describe, it, before, after, mock } from "node:test";
import assert from "node:assert";
import request from "supertest";
import express from "express";

process.env.DATABASE_URL = "postgres://dummy:dummy@localhost:5432/dummy";
process.env.REPLIT_DOMAINS = "dummy.replit.app";
process.env.ISSUER_URL = "https://dummy.issuer";
process.env.REPL_ID = "dummy-client-id";
process.env.SESSION_SECRET = "dummy-secret";
process.env.INSTAGRAM_CLIENT_ID = "dummy-ig-client";
process.env.INSTAGRAM_CLIENT_SECRET = "dummy-ig-secret";

import { storage } from "../storage.js";
import { registerRoutes } from "../routes.js";

// Note: routes.ts treats orgId as UUID, NOT parseInt!
// "Invalid uuid" error from Zod proves it expects a UUID.
const VALID_ORG_ID_STR = "123e4567-e89b-12d3-a456-426614174000";

describe("POST /api/creators/:orgId integration test", () => {
  let app: express.Express;

  before(async () => {
    // Mock global fetch instead of openid-client directly to avoid "Cannot redefine property" on read-only exports
    const originalFetch = global.fetch;
    global.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      if (input.toString().includes("dummy.issuer") || input.toString().includes("replit.com/oidc") || input.toString().includes("dummy.replit.app")) {
        return new Response(JSON.stringify({
          issuer: "https://dummy.issuer",
          authorization_endpoint: "https://dummy.issuer/auth",
          token_endpoint: "https://dummy.issuer/token",
          jwks_uri: "https://dummy.issuer/jwks",
        }), { status: 200, headers: { 'Content-Type': 'application/json' }});
      }
      return originalFetch(input, init);
    };

    app = express();
    app.use(express.json());

    // Fake user authentication middleware globally so we pass `isAuthenticated` checks
    // We actually just want to set `req.user` before the route's middleware runs.
    app.use((req: any, res, next) => {
      // The real `isAuthenticated` checks `req.isAuthenticated()` and `user.expires_at`
      req.isAuthenticated = () => true;
      req.user = {
        claims: { sub: "test-user-id" },
        expires_at: Math.floor(Date.now() / 1000) + 3600 // Valid 1 hour
      };
      next();
    });

    // Mock storage methods
    mock.method(storage, 'getUserOrganization', async (userId: string, orgId: string) => {
      if (userId === "test-user-id" && orgId === VALID_ORG_ID_STR) {
        return { id: "user-org-123", userId, organizationId: VALID_ORG_ID_STR, role: "admin" };
      }
      return null;
    });

    mock.method(storage, 'createCreator', async (creatorData: any) => {
      return {
        id: "creator-id-123",
        userId: "test-user-id",
        organizationId: creatorData.organizationId,
        name: creatorData.name,
        email: creatorData.email,
        bio: creatorData.bio,
        skills: creatorData.skills,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    });

    // We can just call registerRoutes now!
    await registerRoutes(app);

    // Cleanup fetch
    global.fetch = originalFetch;
  });

  after(() => {
    mock.restoreAll();
  });

  it("should create a creator successfully", async () => {
    const creatorPayload = {
      name: "New Test Creator",
      email: "newtest@example.com",
      bio: "New test bio",
      location: "San Francisco",
      skills: ["Testing", "TypeScript"]
    };

    const response = await request(app)
      .post(`/api/creators/${VALID_ORG_ID_STR}`)
      .send(creatorPayload);

    assert.strictEqual(response.status, 200, `Expected 200 but got ${response.status} with body ${JSON.stringify(response.body)}`);
    assert.strictEqual(response.body.name, creatorPayload.name);
    assert.strictEqual(response.body.email, creatorPayload.email);
    assert.strictEqual(response.body.organizationId, VALID_ORG_ID_STR);
  });

  it("should deny access if user does not belong to organization", async () => {
    const creatorPayload = {
      name: "New Test Creator",
      email: "newtest@example.com"
    };

    const response = await request(app)
      .post("/api/creators/999e4567-e89b-12d3-a456-426614174000")
      .send(creatorPayload);

    assert.strictEqual(response.status, 403);
    assert.deepStrictEqual(response.body, { message: "Access denied" });
  });

  it("should return 500 on validation failure or missing required fields", async () => {
    const invalidPayload = {
      // missing name and email
      bio: "This is a bio"
    };

    const response = await request(app)
      .post(`/api/creators/${VALID_ORG_ID_STR}`)
      .send(invalidPayload);

    assert.strictEqual(response.status, 500);
  });
});
