import test from 'node:test';
import assert from 'node:assert';
import { setupInstagramAuth } from './instagramAuth';
import express from 'express';
import passport from 'passport';

test('Instagram Strategy Initialization Error Path', async () => {
    // Save original environment
    const originalEnv = { ...process.env };

    // Set required variables so it doesn't return early
    process.env.INSTAGRAM_CLIENT_ID = 'test_client_id';
    process.env.INSTAGRAM_CLIENT_SECRET = 'test_client_secret';

    const app = express();

    // Mock passport.use to throw an error
    const originalUse = passport.use;
    const forcedError = new Error('Forced passport.use error');
    passport.use = () => {
        throw forcedError;
    };

    // Capture console.warn
    const originalWarn = console.warn;
    const warnings: any[][] = [];
    console.warn = (...args) => {
        warnings.push(args);
    };

    try {
        await setupInstagramAuth(app);

        // Assert that the warning was logged
        assert.ok(warnings.some(args => args[0] === 'Failed to initialize Instagram Auth strategy:' && args[1] === forcedError));
        assert.ok(warnings.some(args => args[0] === 'Instagram features will be disabled.'));
    } finally {
        // Restore everything
        if (originalEnv.INSTAGRAM_CLIENT_ID !== undefined) {
            process.env.INSTAGRAM_CLIENT_ID = originalEnv.INSTAGRAM_CLIENT_ID;
        } else {
            delete process.env.INSTAGRAM_CLIENT_ID;
        }

        if (originalEnv.INSTAGRAM_CLIENT_SECRET !== undefined) {
            process.env.INSTAGRAM_CLIENT_SECRET = originalEnv.INSTAGRAM_CLIENT_SECRET;
        } else {
            delete process.env.INSTAGRAM_CLIENT_SECRET;
        }
        passport.use = originalUse;
        console.warn = originalWarn;
    }
});
