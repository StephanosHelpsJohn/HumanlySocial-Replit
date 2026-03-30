import "./setupEnv.ts";
import { test, describe, before, mock, after } from "node:test";
import assert from "node:assert";
import express from "express";
import session from "express-session";
import passport from "passport";
import supertest from "supertest";
import { storage } from "./storage.ts";

// Mock nock for openid-client discovery
import nock from "nock";
nock('https://test.repl.co')
  .persist()
  .get('/.well-known/openid-configuration')
  .reply(200, {
    issuer: 'https://test.repl.co',
    authorization_endpoint: 'https://test.repl.co/auth',
    token_endpoint: 'https://test.repl.co/token',
    userinfo_endpoint: 'https://test.repl.co/userinfo',
    jwks_uri: 'https://test.repl.co/jwks'
  });

describe("POST /api/admin/seed-data", () => {
  let app: express.Express;
  let request: supertest.SuperTest<supertest.Test>;

  before(async () => {
    app = express();
    app.use(express.json());

    // Setup session and passport for authentication
    app.use(session({ secret: "test", resave: false, saveUninitialized: true }));
    app.use(passport.initialize());
    app.use(passport.session());

    // Override the isAuthenticated method dynamically.
    // The issue was that replitAuth.ts exports `isAuthenticated` as a function which routes.ts imports.
    // However, the `isAuthenticated` function checks `req.isAuthenticated()`
    // which comes from passport!
    // Passport adds `req.isAuthenticated()` in `passport.initialize()`.
    // Wait, let's see why it returned 401. Maybe our mock wasn't set correctly or
    // maybe req.isAuthenticated() is overwritten by passport.initialize()?
    app.use((req, res, next) => {
      // req.isAuthenticated is set by passport.initialize(), so we override it after.
      req.isAuthenticated = () => {
         if (req.headers['x-unauthenticated'] === 'true') return false;
         return true;
      };

      req.user = {
        id: "test-user-id",
        claims: { sub: "test-user-id" },
        expires_at: Math.floor(Date.now() / 1000) + 3600 // expires in 1 hour
      } as any;

      next();
    });

    // Mock storage layer
    mock.method(storage, 'getAllOrganizations', () => Promise.resolve([]));
    mock.method(storage, 'createOrganization', () => Promise.resolve({ id: "test-org-id" }));
    mock.method(storage, 'getUser', () => Promise.resolve({ id: "test-user-id" }));
    mock.method(storage, 'getAllUsers', () => Promise.resolve([{ id: "test-user-id" }]));
    mock.method(storage, 'createUserOrganization', () => Promise.resolve({}));
    mock.method(storage, 'createCreator', () => Promise.resolve({}));
    mock.method(storage, 'createAnalyticsMetric', () => Promise.resolve({}));
    mock.method(storage, 'createPost', () => Promise.resolve({}));
    mock.method(storage, 'createAIReport', () => Promise.resolve({}));
    mock.method(storage, 'createMediaAsset', () => Promise.resolve({}));

    const { registerRoutes } = await import("./routes.ts");

    await registerRoutes(app);
    request = supertest(app);
  });

  after(() => {
    mock.restoreAll();
    nock.cleanAll();
  });

  test("should seed data successfully for authenticated user in development", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";

    const response = await request.post("/api/admin/seed-data");

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.message, "Dummy data seeded successfully!");
    assert.strictEqual(response.body.organizationId, "test-org-id");

    process.env.NODE_ENV = originalEnv;
  });

  test("should handle error when seeding data fails", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";

    mock.restoreAll();
    // Re-apply mocks, but make createOrganization fail
    mock.method(storage, 'getAllOrganizations', () => Promise.resolve([]));
    mock.method(storage, 'createOrganization', () => Promise.reject(new Error("Storage failed")));
    mock.method(storage, 'getUser', () => Promise.resolve({ id: "test-user-id" }));
    mock.method(storage, 'getAllUsers', () => Promise.resolve([{ id: "test-user-id" }]));

    const response = await request.post("/api/admin/seed-data");

    assert.strictEqual(response.status, 500);
    assert.strictEqual(response.body.message, "Failed to seed dummy data");

    process.env.NODE_ENV = originalEnv;
  });

  test("should reject seeding data in production", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";

    const response = await request.post("/api/admin/seed-data");

    assert.strictEqual(response.status, 403);
    assert.strictEqual(response.body.message, "Seeding not allowed in production");

    process.env.NODE_ENV = originalEnv;
  });

  test("should return 401 when unauthenticated", async () => {
    const response = await request
      .post("/api/admin/seed-data")
      .set('x-unauthenticated', 'true');

    assert.strictEqual(response.status, 401);
  });
});
