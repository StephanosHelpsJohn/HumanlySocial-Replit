import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import supertest from 'supertest';
import { setupInstagramAuth } from './instagramAuth.ts';

describe('Instagram Auth', () => {
  let app: express.Express;

  beforeEach(() => {
    // Save original env vars
    process.env.ORIGINAL_INSTAGRAM_CLIENT_ID = process.env.INSTAGRAM_CLIENT_ID || '';
    process.env.ORIGINAL_INSTAGRAM_CLIENT_SECRET = process.env.INSTAGRAM_CLIENT_SECRET || '';

    // Create fresh app for each test
    app = express();
  });

  afterEach(() => {
    // Restore env vars
    process.env.INSTAGRAM_CLIENT_ID = process.env.ORIGINAL_INSTAGRAM_CLIENT_ID;
    process.env.INSTAGRAM_CLIENT_SECRET = process.env.ORIGINAL_INSTAGRAM_CLIENT_SECRET;
  });

  describe('Fallback Route (No OAuth Config)', () => {
    beforeEach(async () => {
      // Unset env vars to trigger fallback route
      delete process.env.INSTAGRAM_CLIENT_ID;
      delete process.env.INSTAGRAM_CLIENT_SECRET;

      await setupInstagramAuth(app);
    });

    test('should return 400 when organizationId is omitted', async () => {
      const response = await supertest(app).get('/api/auth/instagram');
      assert.strictEqual(response.status, 400);
      assert.strictEqual(response.body.error, 'Organization ID required');
    });

    test('should redirect successfully when organizationId is provided', async () => {
      const response = await supertest(app).get('/api/auth/instagram?organizationId=123');
      assert.strictEqual(response.status, 302);
      assert.strictEqual(response.headers.location, '/instagram?setup=required&orgId=123');
    });

    test('should handle errors during redirect gracefully', async () => {
      // Add middleware to monkey-patch res.redirect to throw an error
      app.use('/api/auth/instagram', (req, res, next) => {
        const originalRedirect = res.redirect.bind(res);
        res.redirect = (url: string) => {
          throw new Error('Simulated redirect error');
        };
        next();
      });

      // Need to re-setup route since middleware needs to be before it to wrap res
      // Wait, setupInstagramAuth just adds app.get. The middleware must be added before setupInstagramAuth.
      // So let's create a new app for this specific test
      const errorApp = express();
      errorApp.use((req, res, next) => {
        res.redirect = () => {
          throw new Error('Simulated redirect error');
        };
        next();
      });
      await setupInstagramAuth(errorApp);

      const response = await supertest(errorApp).get('/api/auth/instagram?organizationId=123');
      assert.strictEqual(response.status, 500);
      assert.strictEqual(response.body.error, 'Internal server error');
    });
  });
});
