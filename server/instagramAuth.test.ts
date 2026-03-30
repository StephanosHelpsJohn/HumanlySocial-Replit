import './setupEnv.ts'; // Load env vars first
import { describe, it, before, after, mock } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import session from 'express-session';
import passport from 'passport';
import request from 'supertest';
import { setupInstagramAuth } from './instagramAuth.ts';

describe('Instagram Auth Routes', () => {
  let app: express.Express;

  before(async () => {
    // Mock global.fetch to prevent network calls during setup
    global.fetch = mock.fn();

    app = express();

    // Mock passport.use instead of mock.module, since mock.module is not supported in this environment
    mock.method(passport, 'use', (strategy: any) => {
      // Create a mock strategy that redirects to our mock login page
      strategy.authenticate = function(req: any, options: any) {
        req.res.redirect('/mock-instagram-login?state=' + encodeURIComponent(options.state));
      };
      return passport;
    });

    // We also need to mock passport.authenticate
    mock.method(passport, 'authenticate', (strategyName: string, options: any) => {
      return (req: any, res: any, next: any) => {
        if (strategyName === 'instagram') {
          res.redirect('/mock-instagram-login?state=' + encodeURIComponent(options.state));
        } else {
          next();
        }
      };
    });

    // Express session is required by Passport
    app.use(session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: true
    }));

    // Initialize passport
    app.use(passport.initialize());
    app.use(passport.session());

    // Passport needs to have serializeUser/deserializeUser configured when using sessions
    passport.serializeUser((user, done) => done(null, user));
    passport.deserializeUser((user, done) => done(null, user));

    // Wait for the auth setup
    await setupInstagramAuth(app);
  });

  after(() => {
    mock.restoreAll();
  });

  describe('GET /api/auth/instagram', () => {
    it('should call passport.authenticate with undefined state when orgId is missing', async () => {
      const response = await request(app)
        .get('/api/auth/instagram')
        .expect(302); // Redirect from MockStrategy

      // When state is undefined, passport shouldn't pass it or it passes "undefined" string literal depending on encoding
      assert.ok(
        response.headers.location.includes('/mock-instagram-login'),
        'Should redirect to mock login'
      );
      assert.ok(
        response.headers.location.includes('state=undefined') || !response.headers.location.includes('state='),
        `Should not have a valid state. Got location: ${response.headers.location}`
      );
    });

    it('should call passport.authenticate with base64 encoded state when orgId is provided', async () => {
      const orgId = '123e4567-e89b-12d3-a456-426614174000';
      const expectedState = Buffer.from(JSON.stringify({ orgId })).toString('base64');

      const response = await request(app)
        .get(`/api/auth/instagram?orgId=${orgId}`)
        .expect(302); // Redirect from MockStrategy

      assert.strictEqual(
        response.headers.location,
        `/mock-instagram-login?state=${encodeURIComponent(expectedState)}`
      );
    });
  });
});
