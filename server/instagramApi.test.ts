import test, { mock } from 'node:test';
import assert from 'node:assert';
import { InstagramApiService } from './instagramApi.js';

test('InstagramApiService.getAccountInsights handles PERSONAL account', async (t) => {
  mock.method(InstagramApiService, 'getUserInfo', async () => {
    return {
      id: '123',
      username: 'test',
      account_type: 'PERSONAL',
      media_count: 0,
      followers_count: 0,
      follows_count: 0
    };
  });

  const result = await InstagramApiService.getAccountInsights('fake_token');

  assert.deepStrictEqual(result, {});

  mock.restoreAll();
});
