import { InstagramApiService } from './server/instagramApi.js';
import axios from 'axios';
import { mock } from 'node:test';

async function runBenchmark() {
  const mediaItems = Array.from({ length: 50 }, (_, i) => ({
    id: `media_${i}`,
    media_type: i % 2 === 0 ? 'IMAGE' : 'VIDEO',
    media_url: 'http://example.com',
    permalink: 'http://example.com',
    timestamp: new Date().toISOString(),
    like_count: 10,
    comments_count: 5
  }));

  // Mock getUserInfo
  mock.method(InstagramApiService, 'getUserInfo', async () => ({
    id: 'user1',
    username: 'testuser',
    account_type: 'BUSINESS',
    media_count: 50,
    followers_count: 1000,
    follows_count: 100
  }));

  // Mock getAccountInsights
  mock.method(InstagramApiService, 'getAccountInsights', async () => ({
    account_insights: { profile_visits: 100 },
    story_insights: { story_views: 200 }
  }));

  // Mock getUserMedia
  mock.method(InstagramApiService, 'getUserMedia', async () => mediaItems);

  // Mock getMediaInsights with a simulated network delay
  mock.method(InstagramApiService, 'getMediaInsights', async (id, token, type) => {
    // simulate 50ms network request
    await new Promise(resolve => setTimeout(resolve, 50));
    return {
      impressions: 100,
      reach: 50,
      engagement: 10,
      likes: 10,
      comments: 5,
      reel_plays: type === 'VIDEO' ? 50 : 0,
      reel_watch_time: type === 'VIDEO' ? 1000 : 0
    };
  });

  const start = performance.now();
  await InstagramApiService.getComprehensiveAnalytics('dummy_token');
  const end = performance.now();

  console.log(`Execution time: ${(end - start).toFixed(2)} ms`);
}

runBenchmark().catch(console.error);
