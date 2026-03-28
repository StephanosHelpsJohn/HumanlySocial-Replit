import { test } from 'node:test';
import assert from 'node:assert';
import { InstagramApiService } from './server/instagramApi.ts';
import { storage } from './server/storage.ts';

async function runBenchmark() {
  // Mock the storage methods
  storage.getInstagramAccountsByOrganization = async (orgId) => {
    return [
      { id: 1, username: 'user1', isActive: true, accessToken: 'token1' },
      { id: 2, username: 'user2', isActive: true, accessToken: 'token2' },
      { id: 3, username: 'user3', isActive: true, accessToken: 'token3' },
      { id: 4, username: 'user4', isActive: true, accessToken: 'token4' },
      { id: 5, username: 'user5', isActive: true, accessToken: 'token5' },
    ] as any;
  };

  storage.updateInstagramAccount = async () => {
    return Promise.resolve() as any;
  };

  storage.createAnalyticsMetric = async () => {
    return Promise.resolve() as any;
  };

  // Mock InstagramApiService methods
  InstagramApiService.validateAccessToken = async (token) => {
    await new Promise(resolve => setTimeout(resolve, 50));
    return true;
  };

  InstagramApiService.getComprehensiveAnalytics = async (token) => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return {
      username: 'mockuser',
      followers: 100,
      following: 100,
      posts: 10,
      totalImpressions: 1000,
      totalReach: 500,
      totalEngagement: 100,
      engagementRate: '10.0',
      profileVisits: 50,
      websiteClicks: 10,
      storyViews: 100,
      storyCompletionRate: 80,
      reelPlays: 200,
      videoWatchTime: 1000,
      followerGrowthRate: 5,
      averageImpressions: 100,
      averageEngagement: 10,
      topPerformingPosts: [],
      lastSyncTime: new Date().toISOString()
    };
  };

  console.log('Running benchmark...');
  const start = performance.now();
  await InstagramApiService.syncAccountData('org1');
  const end = performance.now();

  console.log(`Execution time: ${end - start} ms`);
}

runBenchmark().catch(console.error);
