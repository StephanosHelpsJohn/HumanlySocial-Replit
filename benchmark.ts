import { db } from './server/db.ts';
import { storage } from './server/storage.ts';
import { mediaAssets, users, organizations } from './shared/schema.ts';
import { v4 as uuidv4 } from 'uuid';
import { eq, inArray } from 'drizzle-orm';

// We'll create a test script that measures performance
// For an N+1 queries vs a batched query.

async function runBenchmark() {
  console.log('Starting benchmark...');

  try {
    // Generate some dummy data first
    const testUser = await storage.upsertUser({
      id: uuidv4(),
      username: 'test_user_' + Date.now(),
      email: 'test_' + Date.now() + '@example.com',
      avatarUrl: '',
      replitId: 'replit_' + Date.now(),
      accessToken: '',
      refreshToken: '',
      tokenExpiresAt: new Date()
    });

    const testOrg = await storage.createOrganization({
      name: 'Test Org Benchmark',
      slug: 'test-org-bench-' + Date.now(),
      settings: {}
    });

    await storage.createUserOrganization({
      userId: testUser.id,
      organizationId: testOrg.id,
      role: 'org_admin'
    });

    const N = 50; // number of media assets
    const mediaIds = [];

    console.log(`Creating ${N} media assets...`);
    for (let i = 0; i < N; i++) {
      const asset = await storage.createMediaAsset({
        organizationId: testOrg.id,
        uploadedBy: testUser.id,
        filename: `bench_file_${i}.jpg`,
        originalName: `bench_file_${i}.jpg`,
        mimeType: 'image/jpeg',
        size: 1024,
        url: `https://example.com/file${i}.jpg`,
        tags: [],
        metadata: {}
      });
      mediaIds.push(asset.id);
    }

    // Benchmark 1: N individual calls (simulating the current logic in storage)
    console.log(`\n--- Benchmark 1: N individual queries (${N} calls) ---`);
    const start1 = performance.now();

    const individualPromises = mediaIds.map(async (id) => {
      return await storage.getMediaAsset(id);
    });

    await Promise.all(individualPromises);

    const end1 = performance.now();
    console.log(`N individual queries took: ${(end1 - start1).toFixed(2)} ms`);

    // Benchmark 2: 1 batched call
    console.log(`\n--- Benchmark 2: 1 Batched query (${N} items) ---`);
    const start2 = performance.now();

    // Simulating the new method that we will implement
    const batchedAssets = await db.select().from(mediaAssets).where(inArray(mediaAssets.id, mediaIds));

    const end2 = performance.now();
    console.log(`Batched query took: ${(end2 - start2).toFixed(2)} ms`);

    const improvement = ((end1 - start1) / (end2 - start2));
    console.log(`\nImprovement: ${improvement.toFixed(2)}x faster`);

    // Clean up
    console.log('\nCleaning up...');
    for (const id of mediaIds) {
      await storage.deleteMediaAsset(id);
    }
    await db.delete(organizations).where(eq(organizations.id, testOrg.id));
    await db.delete(users).where(eq(users.id, testUser.id));

    process.exit(0);
  } catch (error) {
    console.error('Benchmark failed:', error);
    process.exit(1);
  }
}

runBenchmark();
