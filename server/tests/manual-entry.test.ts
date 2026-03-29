// Mock environment variables first before importing modules that depend on them
process.env.REPLIT_DOMAINS = "test.replit.app";
process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
process.env.SESSION_SECRET = "test-secret";
process.env.REPL_ID = "test-id";

import { describe, it, before, after } from "node:test";
import assert from "node:assert";
import express from "express";
import request from "supertest";
import { registerRoutes } from "../routes.js";
import { storage } from "../storage.js";

// Because we cannot easily intercept isAuthenticated module import cleanly with ES modules without complex mock loaders,
// we will instead mount a middleware *before* the router is registered if possible, or use a custom app setup.
// Wait, registerRoutes mounts isAuthenticated on the routes directly.
// However, the test earlier failed because it was returning 401 instead of 200, meaning isAuthenticated blocked it.
// To fix this without module mocking, we can intercept the req object before it hits the route by adding a middleware
// that mocks `req.isAuthenticated()` and `req.user.expires_at`.

describe("POST /api/analytics/:orgId/manual-entry", () => {
  let app: express.Express;
  let server: any;

  before(async () => {
    app = express();
    app.use(express.json());

    // Middleware to mock passport and replitAuth isAuthenticated checks
    app.use((req: any, res, next) => {
      req.user = {
        claims: { sub: "mock-user-123" },
        expires_at: Math.floor(Date.now() / 1000) + 3600 // Expiry in the future to pass `isAuthenticated` check
      };
      req.isAuthenticated = () => true;
      next();
    });

    // Setup routes
    server = await registerRoutes(app);
  });

  after(() => {
    if (server) {
      server.close();
    }
  });

  it("should create a manual metrics entry successfully", async () => {
    // Mock storage methods for this test
    const originalGetUserOrganization = storage.getUserOrganization;
    const originalCreateAnalyticsMetric = storage.createAnalyticsMetric;

    storage.getUserOrganization = async (userId: string, orgId: string) => {
      return {
        id: "mock-user-org-123",
        userId,
        organizationId: orgId,
        role: "manager",
        createdAt: new Date(),
      } as any;
    };

    let createdMetricData: any = null;
    storage.createAnalyticsMetric = async (data: any) => {
      createdMetricData = data;
      return {
        id: "mock-metric-123",
        ...data,
      } as any;
    };

    try {
      const payload = {
        followers: 1000,
        following: 500,
        posts: 50,
        impressions: 2000,
        reach: 1500,
        engagement: 200,
        engagementRate: "1.5",
      };

      const response = await request(app)
        .post("/api/analytics/123/manual-entry")
        .send(payload);

      assert.strictEqual(response.status, 201);
      assert.ok(createdMetricData);
      assert.strictEqual(createdMetricData.followers, 1000);
      assert.strictEqual(createdMetricData.impressions, 2000);
      // routes.ts passes orgId directy to metricsData which is parsed as string in req.params.orgId
      // wait, actually looking at the route, `organizationId: orgId` is string as req.params.orgId is a string
      assert.strictEqual(createdMetricData.organizationId, "123");
      assert.strictEqual(createdMetricData.metadata.source, "manual_entry");
      assert.strictEqual(createdMetricData.metadata.enteredBy, "mock-user-123");

      assert.strictEqual(response.body.id, "mock-metric-123");
      assert.strictEqual(response.body.followers, 1000);
    } finally {
      // Restore original methods
      storage.getUserOrganization = originalGetUserOrganization;
      storage.createAnalyticsMetric = originalCreateAnalyticsMetric;
    }
  });

  it("should return 403 if user does not have access to the organization", async () => {
    const originalGetUserOrganization = storage.getUserOrganization;

    // Simulate user not having access
    storage.getUserOrganization = async () => {
      return undefined;
    };

    try {
      const payload = {
        followers: 1000,
      };

      const response = await request(app)
        .post("/api/analytics/123/manual-entry")
        .send(payload);

      assert.strictEqual(response.status, 403);
      assert.deepStrictEqual(response.body, { message: "Access denied" });
    } finally {
      storage.getUserOrganization = originalGetUserOrganization;
    }
  });
});
