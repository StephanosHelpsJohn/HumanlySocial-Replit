import '../setupEnv.ts'; // ensure we have setupEnv.ts
import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import express from 'express';
import session from 'express-session';
import passport from 'passport';

import { setupInstagramAuth } from '../instagramAuth.ts';

describe('Instagram Auth Callback', () => {
    beforeEach(() => {
        mock.restoreAll();
    });

    test('successful authentication redirects to success page', async () => {
        process.env.INSTAGRAM_CLIENT_ID = 'test_id';
        process.env.INSTAGRAM_CLIENT_SECRET = 'test_secret';

        mock.method(passport, 'authenticate', (strategy: string, options: any) => {
            return (req: any, res: any, next: any) => {
                req.user = {
                    instagramAccount: {
                        username: 'testuser'
                    }
                };
                next();
            };
        });

        const app = express();
        app.use(session({ secret: 'test', resave: false, saveUninitialized: true }));
        app.use(passport.initialize());
        app.use(passport.session());

        await setupInstagramAuth(app);

        const res = await request(app).get('/api/auth/instagram/callback');
        assert.strictEqual(res.status, 302);
        assert.strictEqual(res.header.location, '/instagram-connected?success=true&username=testuser');
    });

    test('authentication failure without instagramAccount redirects to error page', async () => {
        process.env.INSTAGRAM_CLIENT_ID = 'test_id';
        process.env.INSTAGRAM_CLIENT_SECRET = 'test_secret';

        mock.method(passport, 'authenticate', (strategy: string, options: any) => {
            return (req: any, res: any, next: any) => {
                req.user = {}; // No instagramAccount
                next();
            };
        });

        const app = express();
        app.use(session({ secret: 'test', resave: false, saveUninitialized: true }));
        app.use(passport.initialize());
        app.use(passport.session());

        await setupInstagramAuth(app);

        const res = await request(app).get('/api/auth/instagram/callback');
        assert.strictEqual(res.status, 302);
        assert.strictEqual(res.header.location, '/instagram-connected?error=failed');
    });

    test('authentication throwing error redirects to server_error page', async () => {
        process.env.INSTAGRAM_CLIENT_ID = 'test_id';
        process.env.INSTAGRAM_CLIENT_SECRET = 'test_secret';

        mock.method(passport, 'authenticate', (strategy: string, options: any) => {
            return (req: any, res: any, next: any) => {
                const originalRedirect = res.redirect.bind(res);
                res.redirect = (url: string) => {
                    if (url === '/instagram-connected?success=true&username=testuser') {
                        throw new Error('Simulated redirect error');
                    }
                    originalRedirect(url);
                };

                req.user = {
                    instagramAccount: {
                        username: 'testuser'
                    }
                };
                next();
            };
        });

        const app = express();
        app.use(session({ secret: 'test', resave: false, saveUninitialized: true }));
        app.use(passport.initialize());
        app.use(passport.session());

        await setupInstagramAuth(app);

        const res = await request(app).get('/api/auth/instagram/callback');
        assert.strictEqual(res.status, 302);
        assert.strictEqual(res.header.location, '/instagram-connected?error=server_error');
    });
});
