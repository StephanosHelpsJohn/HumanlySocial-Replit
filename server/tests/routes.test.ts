import { test, mock, describe, before, after } from "node:test";
import assert from "node:assert";
import request from "supertest";
import express from "express";

// Set necessary env variables to avoid runtime errors
process.env.DATABASE_URL = "postgres://dummy:dummy@localhost:5432/dummy";
process.env.REPLIT_DOMAINS = "localhost";
process.env.REPL_ID = "dummy_id";
process.env.SESSION_SECRET = "dummy_secret";

import { registerRoutes } from "../routes";
import { storage } from "../storage";
import { db } from "../db";

describe("Organization Routes - Fetch Error Handling", () => {
  let app: express.Express;

  before(async () => {
    app = express();
    app.use(express.json());

    // Middleware to mock authenticated user
    app.use((req: any, res, next) => {
      req.isAuthenticated = () => true;
      req.user = {
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        claims: { sub: "123" }
      };
      next();
    });

    await registerRoutes(app);
  });

  after(() => {
    mock.restoreAll();
  });

  test("should return 500 when fetching organization throws an error", async () => {
    // Mock user organization fetch to bypass access denied check
    mock.method(storage, 'getUserOrganization', async () => {
      return { id: 1, userId: "123", organizationId: "1", role: 'member' };
    });

    // Mock the database query directly to simulate failure, as requested
    mock.method(db.query.organizations, 'findFirst', async () => {
      throw new Error("Simulated database query error");
    });

    const res = await request(app).get('/api/organizations/1');

    assert.strictEqual(res.status, 500);
    assert.deepStrictEqual(res.body, { error: 'Failed to fetch organization' });
  });
});
