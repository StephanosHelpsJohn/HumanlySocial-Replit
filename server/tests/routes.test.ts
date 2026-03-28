import { describe, it } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';
import { storage } from '../storage';
import { UserOrganization, Creator } from '@shared/schema';

// We must override the environment variables so registerRoutes doesn't crash on connection errors.
process.env.REPLIT_DOMAINS = 'dummy.repl.co';
process.env.SESSION_SECRET = 'dummy_secret';
process.env.DATABASE_URL = 'postgresql://dummy:dummy@localhost/dummy';
process.env.REPL_ID = 'dummy_repl_id';

import { registerRoutes } from '../routes';

describe('GET /api/creators/:orgId', () => {
    // Setup express app and register actual routes
    const setupApp = async () => {
        const app = express();
        app.use(express.json());

        await registerRoutes(app);

        // As a fallback for express router internals in case the mock doesn't apply directly to route registration
        if (app._router && app._router.stack) {
            app._router.stack.forEach((layer: any) => {
                if (layer.route) {
                    layer.route.stack.forEach((routeLayer: any) => {
                        if (routeLayer.name === 'isAuthenticated') {
                            routeLayer.handle = (req: any, res: any, next: any) => {
                                req.user = { claims: { sub: 'test-user-id' } };
                                req.isAuthenticated = () => true;
                                next();
                            };
                        }
                    });
                }
            });
        }

        return app;
    };

    it('returns 403 when access is denied', async () => {
        const app = await setupApp();

        // Mock storage response
        const originalGetUserOrg = storage.getUserOrganization;
        storage.getUserOrganization = async () => undefined;

        try {
            const orgId = 1; // Integer, as expected by parseInt
            const response = await request(app).get(`/api/creators/${orgId}`);
            assert.strictEqual(response.status, 403);
            assert.deepStrictEqual(response.body, { message: 'Access denied' });
        } finally {
            storage.getUserOrganization = originalGetUserOrg;
        }
    });

    it('returns a list of creators on success', async () => {
        const app = await setupApp();

        const mockCreators: Creator[] = [{
            id: '123e4567-e89b-12d3-a456-426614174000',
            userId: 'user-uuid',
            organizationId: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Test Creator',
            email: 'test@example.com',
            bio: 'Test bio',
            location: 'New York',
            latitude: '40.7128',
            longitude: '-74.0060',
            skills: ['photography', 'video'],
            portfolio: [],
            rate: '500',
            rateType: 'project',
            rating: '4.5',
            reviewCount: 10,
            status: 'approved',
            profileImage: null,
            socialLinks: {},
            availability: true,
            createdAt: new Date(),
            updatedAt: new Date()
        }];

        const originalGetUserOrg = storage.getUserOrganization;
        const originalSearchCreators = storage.searchCreators;

        // Note: The route in server/routes.ts has a bug where it parses orgId as an integer,
        // but the Drizzle schema for organizations uses a UUID.
        // We will pass an integer to the route to match `parseInt(req.params.orgId)` behavior,
        // and mock storage to expect whatever parseInt returns.
        const requestOrgId = 1;

        storage.getUserOrganization = async () => ({
            id: 'org-membership-uuid',
            userId: 'test-user-id',
            organizationId: requestOrgId.toString(), // The storage might expect a string representation
            role: 'member',
            createdAt: new Date()
        } as unknown as UserOrganization); // typecast to bypass strict uuid checking in test mock

        storage.searchCreators = async () => mockCreators;

        try {
            const response = await request(app).get(`/api/creators/${requestOrgId}`);
            assert.strictEqual(response.status, 200);
            assert.strictEqual(response.body.length, 1);
            assert.strictEqual(response.body[0].id, mockCreators[0].id);
        } finally {
            storage.getUserOrganization = originalGetUserOrg;
            storage.searchCreators = originalSearchCreators;
        }
    });

    it('filters creators based on query params', async () => {
        const app = await setupApp();
        const requestOrgId = 1;

        const originalGetUserOrg = storage.getUserOrganization;
        const originalSearchCreators = storage.searchCreators;

        storage.getUserOrganization = async () => ({
            id: 'org-membership-uuid',
            userId: 'test-user-id',
            organizationId: requestOrgId.toString(),
            role: 'member',
            createdAt: new Date()
        } as unknown as UserOrganization);

        let receivedFilters: any;
        storage.searchCreators = async (orgId, filters) => {
            receivedFilters = filters;
            return [];
        };

        try {
            const response = await request(app).get(`/api/creators/${requestOrgId}?location=London&skills=video,editing&minRate=100&maxRate=1000`);
            assert.strictEqual(response.status, 200);
            assert.deepStrictEqual(receivedFilters, {
                location: 'London',
                skills: ['video', 'editing'],
                minRate: 100,
                maxRate: 1000
            });
        } finally {
            storage.getUserOrganization = originalGetUserOrg;
            storage.searchCreators = originalSearchCreators;
        }
    });
});
