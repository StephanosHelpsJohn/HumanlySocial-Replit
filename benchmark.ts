import { InstagramApiService } from './server/instagramApi.ts';
import axios from 'axios';

// Mock axios
const originalGet = axios.get;

axios.get = async (url, config) => {
  // simulate network latency
  await new Promise(resolve => setTimeout(resolve, 50));

  if (url.includes('/me/media')) {
    const data = Array.from({ length: 50 }, (_, i) => ({
      id: `media_${i}`,
      media_type: i % 5 === 0 ? 'VIDEO' : 'IMAGE',
      like_count: 10,
      comments_count: 2
    }));
    return { data: { data } } as any;
  }

  if (url.includes('/insights')) {
    return {
      data: {
        data: [
          { name: 'impressions', values: [{ value: 100 }] },
          { name: 'reach', values: [{ value: 50 }] },
          { name: 'engagement', values: [{ value: 10 }] }
        ]
      }
    } as any;
  }

  if (url.includes('/me')) {
    return {
      data: {
        id: 'user_1',
        username: 'test_user',
        account_type: 'BUSINESS',
        media_count: 50,
        followers_count: 1000,
        follows_count: 100
      }
    } as any;
  }

  return { data: { data: [] } } as any;
};

async function runBenchmark() {
  console.log('Starting benchmark...');
  const start = performance.now();
  await InstagramApiService.getComprehensiveAnalytics('fake_token');
  const end = performance.now();
  console.log(`Execution time: ${(end - start).toFixed(2)} ms`);
}

runBenchmark().catch(console.error).finally(() => {
  axios.get = originalGet;
});
