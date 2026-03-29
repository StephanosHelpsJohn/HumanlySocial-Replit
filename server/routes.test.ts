// Must set env vars before ANY imports
process.env.REPLIT_DOMAINS = "test.replit.app";
process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
process.env.SESSION_SECRET = "test-secret";
process.env.REPL_ID = "test-repl-id";
process.env.ISSUER_URL = "https://replit.com/oidc";

import { describe, it, mock, beforeEach, afterEach } from "node:test";
import assert from "node:assert";
import express from "express";
import request from "supertest";

import { storage } from "./storage.ts";
import { registerRoutes } from "./routes.ts";

describe("GET /api/analytics/:orgId/metrics", async () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    app.use(express.json());

    // Passport's isAuthenticated checks `req.isAuthenticated()`
    // which returns true if a user is set. Since we are testing /api/analytics routes,
    // we want to bypass the actual passport OIDC login.
    // We can inject a middleware that logs in a dummy user BEFORE registerRoutes.

    app.use((req: any, res, next) => {
      // Stub isAuthenticated for the passport middleware
      req.isAuthenticated = () => true;
      req.user = { claims: { sub: "test-user-id" }, expires_at: Date.now() * 2 };
      next();
    });

    // Instead of mocking setupAuth, which throws because ESM bindings are immutable,
    // we'll just let registerRoutes run it. It will hit replit.com/oidc once for config.
    await registerRoutes(app);
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it("returns 403 Forbidden when user is not a member of the organization", async () => {
    mock.method(storage, "getUserOrganization", async () => undefined);

    const response = await request(app).get("/api/analytics/1/metrics");

    assert.strictEqual(response.status, 403);
    assert.deepStrictEqual(response.body, { message: "Access denied" });
  });

  it("returns mock analytics data when demo=true is provided", async () => {
    mock.method(storage, "getUserOrganization", async () => ({ role: "org_admin" }));

    const response = await request(app).get("/api/analytics/1/metrics?demo=true");

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.latest.metadata.isDemoData, true);
  });

  it("returns actual metrics and latest analytics data from storage when demo mode is not enabled", async () => {
    mock.method(storage, "getUserOrganization", async () => ({ role: "org_admin" }));

    const mockMetrics = [{ id: "metric-1", followers: 100 }];
    const mockLatest = { id: "metric-1", followers: 100 };

    mock.method(storage, "getAnalyticsMetrics", async () => mockMetrics);
    mock.method(storage, "getLatestMetrics", async () => mockLatest);

    const response = await request(app).get("/api/analytics/1/metrics");

    assert.strictEqual(response.status, 200);
    assert.deepStrictEqual(response.body, { metrics: mockMetrics, latest: mockLatest });
  });
});
