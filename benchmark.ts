import { InstagramApiService } from './server/instagramApi.ts';

async function runBenchmark() {
  const originalGetUserInfo = InstagramApiService.getUserInfo;
  const originalGetAccountInsights = InstagramApiService.getAccountInsights;
  const originalGetUserMedia = InstagramApiService.getUserMedia;
  const originalGetMediaInsights = InstagramApiService.getMediaInsights;

  InstagramApiService.getUserInfo = async () => ({ followers_count: 1000, follows_count: 500, media_count: 100 });
  InstagramApiService.getAccountInsights = async () => ({
    account_insights: { profile_visits: 10, website_clicks: 5 },
    story_insights: { story_views: 20, story_completion_rate: 0.8 }
  });

  // Create 50 fake media items
  const mockMedia = Array.from({ length: 50 }).map((_, i) => ({
    id: `media_${i}`,
    media_type: i % 5 === 0 ? 'VIDEO' : 'IMAGE',
    like_count: 10,
    comments_count: 2
  }));
  InstagramApiService.getUserMedia = async () => mockMedia as any;

  // Simulate network latency (e.g., 50ms)
  InstagramApiService.getMediaInsights = async (id, token, type) => {
    await new Promise(resolve => setTimeout(resolve, 50));
    return {
      impressions: 100, reach: 80, engagement: 20, likes: 10, comments: 2, saves: 1, shares: 1,
      reel_plays: type === 'VIDEO' ? 50 : 0,
      reel_watch_time: type === 'VIDEO' ? 1000 : 0
    };
  };

  console.log("Starting benchmark for getComprehensiveAnalytics...");
  const start = performance.now();

  try {
    await InstagramApiService.getComprehensiveAnalytics('fake_token');
    const end = performance.now();
    console.log(`Execution time: ${(end - start).toFixed(2)} ms`);
  } catch (err) {
    console.error("Error during benchmark:", err);
  } finally {
    // Restore
    InstagramApiService.getUserInfo = originalGetUserInfo;
    InstagramApiService.getAccountInsights = originalGetAccountInsights;
    InstagramApiService.getUserMedia = originalGetUserMedia;
    InstagramApiService.getMediaInsights = originalGetMediaInsights;
  }
}

runBenchmark();
