import { test, mock, describe } from "node:test";
import assert from "node:assert";
import express from "express";
import supertest from "supertest";

// Set environment variables BEFORE importing files that depend on them
process.env.REPLIT_DOMAINS = "test.replit.dev";
process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";

describe("Analytics routes", async () => {
  const routesModule = await import("../routes");
  const storageModule = await import("../storage");

  test("POST /api/analytics/:orgId/manual-entry returns 500 when storage fails", async (t) => {
    const app = express();
    app.use(express.json());

    // Middleware to set user since isAuthenticated usually does this
    app.use((req: any, res: any, next: any) => {
      req.user = { claims: { sub: "test-user-id" } };
      next();
    });

    const { storage } = storageModule;
    const { handleManualMetricsEntry } = routesModule;

    // Mock getUserOrganization to return a valid user role
    mock.method(storage, 'getUserOrganization', async () => ({
      userId: "test-user-id",
      organizationId: "test-org-id",
      role: "admin"
    }));

    // Mock createAnalyticsMetric to throw an error
    mock.method(storage, 'createAnalyticsMetric', async () => {
      throw new Error("Database insertion failed");
    });

    // Mount the real extracted handler
    app.post('/api/analytics/:orgId/manual-entry', handleManualMetricsEntry);

    const response = await supertest(app)
      .post('/api/analytics/test-org-id/manual-entry')
      .send({
        followers: "100",
        following: "50"
      });

    assert.strictEqual(response.status, 500);
    assert.deepStrictEqual(response.body, { error: "Failed to add metrics" });

    mock.restoreAll();
  });
});
