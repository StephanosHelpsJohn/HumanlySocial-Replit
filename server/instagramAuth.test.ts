import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import session from 'express-session';
import passport from 'passport';
import supertest from 'supertest';
import { setupInstagramAuth } from './instagramAuth.ts';

// Set up the environment required for instagram auth
process.env.INSTAGRAM_CLIENT_ID = 'test-client-id';
process.env.INSTAGRAM_CLIENT_SECRET = 'test-client-secret';

describe('Instagram Auth Security Fixes', () => {
  let app: express.Express;

  beforeEach(async () => {
    // Clear mocks before each run
    mock.restoreAll();

    app = express();
    app.use(session({ secret: 'test-secret', resave: false, saveUninitialized: true }));
    app.use(passport.initialize());
    app.use(passport.session());

    // Mock passport.authenticate to bypass real authentication and inject a user
    mock.method(passport, 'authenticate', (strategy: string, options: any) => {
      return (req: any, res: any, next: any) => {
        // Inject a malicious username to verify URL encoding
        req.user = {
          instagramAccount: {
            username: 'malicious\r\nusername' // Contains CRLF to test for HTTP Response Splitting
          }
        };
        next();
      };
    });

    await setupInstagramAuth(app);
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it('should securely URL-encode the Instagram username on redirect', async () => {
    const response = await supertest(app)
      .get('/api/auth/instagram/callback')
      .expect(302); // Expecting a redirect

    // Check that the redirect location has the properly encoded username
    assert.ok(response.headers.location);
    assert.strictEqual(
      response.headers.location,
      '/instagram-connected?success=true&username=malicious%0D%0Ausername'
    );
  });
});
