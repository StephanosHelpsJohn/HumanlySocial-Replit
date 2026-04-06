import { InstagramApiService } from './server/instagramApi.ts';
import { storage } from './server/storage.ts';

async function runBenchmark() {
  const organizationId = 'test-org-id';
  const numAccounts = 10;

  // Mock storage
  storage.getInstagramAccountsByOrganization = async () => {
    return Array.from({ length: numAccounts }, (_, i) => ({
      id: `acc-${i}`,
      organizationId,
      username: `user${i}`,
      accessToken: `token${i}`,
      isActive: true,
      instagramId: `ig-${i}`
    })) as any;
  };

  storage.updateInstagramAccount = async () => { return {} as any; };
  storage.createAnalyticsMetric = async () => { return {} as any; };

  // Mock API methods to simulate network latency
  InstagramApiService.validateAccessToken = async () => {
    await new Promise(r => setTimeout(r, 50));
    return true;
  };

  InstagramApiService.getComprehensiveAnalytics = async () => {
    await new Promise(r => setTimeout(r, 100));
    return {
      username: 'test',
      followers: 100,
      following: 100,
      posts: 10,
      totalImpressions: 1000,
      totalReach: 500,
      totalEngagement: 50,
      engagementRate: 5,
      profileVisits: 10,
      websiteClicks: 5,
      storyViews: 100,
      storyCompletionRate: 50,
      reelPlays: 200,
      videoWatchTime: 1000,
      followerGrowthRate: 1,
      averageImpressions: 100,
      averageEngagement: 5,
      topPerformingPosts: [],
      lastSyncTime: new Date().toISOString()
    };
  };

  const start = performance.now();
  await InstagramApiService.syncAccountData(organizationId);
  const end = performance.now();

  console.log(`Time taken to sync ${numAccounts} accounts: ${end - start}ms`);
}

runBenchmark().catch(console.error);
