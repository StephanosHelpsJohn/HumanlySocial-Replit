import './setupEnv.ts';
import test from 'node:test';
import assert from 'node:assert';
import axios from 'axios';
import { InstagramApiService } from './instagramApi.ts';

test('InstagramApiService', async (t) => {
  await t.test('getUserInfo', async (t) => {
    await t.test('should return user info successfully', async (t) => {
      const mockUserInfo = {
        id: '123',
        username: 'testuser',
        account_type: 'BUSINESS',
        media_count: 10,
        followers_count: 100,
        follows_count: 50
      };

      t.mock.method(axios, 'get', async () => ({ data: mockUserInfo }));

      const result = await InstagramApiService.getUserInfo('mock_token');
      assert.deepStrictEqual(result, mockUserInfo);

      const mockCall = (axios.get as any).mock.calls[0];
      assert.strictEqual(mockCall.arguments[0], 'https://graph.instagram.com/me');
      assert.deepStrictEqual(mockCall.arguments[1].params, {
        fields: 'id,username,account_type,media_count,followers_count,follows_count',
        access_token: 'mock_token'
      });
    });

    await t.test('should throw error when api call fails', async (t) => {
      t.mock.method(axios, 'get', async () => {
        throw new Error('API Error');
      });

      await assert.rejects(
        InstagramApiService.getUserInfo('mock_token'),
        /Failed to fetch Instagram user information/
      );
    });
  });

  await t.test('getAccountInsights', async (t) => {
    await t.test('should return empty object for personal account', async (t) => {
      // Mock getUserInfo to return a personal account
      t.mock.method(InstagramApiService, 'getUserInfo', async () => ({
        account_type: 'PERSONAL'
      }));

      const result = await InstagramApiService.getAccountInsights('mock_token');
      assert.deepStrictEqual(result, {});
    });

    await t.test('should return insights for business account', async (t) => {
      t.mock.method(InstagramApiService, 'getUserInfo', async () => ({
        account_type: 'BUSINESS'
      }));

      // We need to mock axios.get for two calls: /me/insights and /me/stories
      t.mock.method(axios, 'get', async (url: string) => {
        if (url.endsWith('/me/insights')) {
          return {
            data: {
              data: [
                { name: 'impressions', values: [{ value: 1000 }] },
                { name: 'reach', values: [{ value: 500 }] }
              ]
            }
          };
        } else if (url.endsWith('/me/stories')) {
          return {
            data: {
              data: [
                { id: '1', impressions: 100, exits: 10 },
                { id: '2', impressions: 200, exits: 20 }
              ]
            }
          };
        }
        return { data: { data: [] } };
      });

      const result = await InstagramApiService.getAccountInsights('mock_token');

      assert.deepStrictEqual(result.account_insights, {
        impressions: 1000,
        reach: 500
      });

      assert.deepStrictEqual(result.story_insights, {
        story_views: 300,
        story_exits: 30,
        story_completion_rate: 90 // (300 - 30) / 300 * 100 = 90
      });
    });
  });
  await t.test('getUserMedia', async (t) => {
    await t.test('should return media array', async (t) => {
      const mockMedia = [
        { id: '1', media_type: 'IMAGE', media_url: 'http://example.com/1.jpg' },
        { id: '2', media_type: 'VIDEO', media_url: 'http://example.com/2.mp4' }
      ];

      t.mock.method(axios, 'get', async () => ({
        data: { data: mockMedia }
      }));

      const result = await InstagramApiService.getUserMedia('mock_token', 10);
      assert.deepStrictEqual(result, mockMedia);

      const mockCall = (axios.get as any).mock.calls[0];
      assert.strictEqual(mockCall.arguments[0], 'https://graph.instagram.com/me/media');
      assert.strictEqual(mockCall.arguments[1].params.limit, 10);
      assert.strictEqual(mockCall.arguments[1].params.access_token, 'mock_token');
    });

    await t.test('should throw error when api call fails', async (t) => {
      t.mock.method(axios, 'get', async () => {
        throw new Error('API Error');
      });

      await assert.rejects(
        InstagramApiService.getUserMedia('mock_token'),
        /Failed to fetch Instagram media/
      );
    });
  });

  await t.test('getMediaInsights', async (t) => {
    await t.test('should return insights for IMAGE', async (t) => {
      t.mock.method(axios, 'get', async () => ({
        data: {
          data: [
            { name: 'impressions', values: [{ value: 500 }] },
            { name: 'reach', values: [{ value: 250 }] },
            { name: 'likes', values: [{ value: 50 }] }
          ]
        }
      }));

      const result = await InstagramApiService.getMediaInsights('media_1', 'mock_token', 'IMAGE');

      assert.deepStrictEqual(result, {
        impressions: 500,
        reach: 250,
        likes: 50
      });

      const mockCall = (axios.get as any).mock.calls[0];
      assert.strictEqual(mockCall.arguments[0], 'https://graph.instagram.com/media_1/insights');
      assert.ok(!mockCall.arguments[1].params.metric.includes('plays'), 'IMAGE metric should not include video specific metrics');
    });

    await t.test('should return insights for VIDEO including video specific metrics', async (t) => {
      t.mock.method(axios, 'get', async () => ({
        data: {
          data: [
            { name: 'impressions', values: [{ value: 600 }] },
            { name: 'plays', values: [{ value: 1000 }] },
            { name: 'video_views', values: [{ value: 5000 }] }
          ]
        }
      }));

      const result = await InstagramApiService.getMediaInsights('media_2', 'mock_token', 'VIDEO');

      assert.deepStrictEqual(result, {
        impressions: 600,
        reel_plays: 1000,
        reel_watch_time: 5000
      });

      const mockCall = (axios.get as any).mock.calls[0];
      assert.ok(mockCall.arguments[1].params.metric.includes('plays'), 'VIDEO metric should include plays');
    });

    await t.test('should return empty object on error', async (t) => {
      t.mock.method(axios, 'get', async () => {
        throw new Error('API Error');
      });

      const result = await InstagramApiService.getMediaInsights('media_err', 'mock_token', 'IMAGE');
      assert.deepStrictEqual(result, {});
    });
  });
  await t.test('createMediaContainer', async (t) => {
    await t.test('should create media container', async (t) => {
      t.mock.method(axios, 'post', async () => ({
        data: { id: 'container_123' }
      }));

      const result = await InstagramApiService.createMediaContainer('mock_token', 'http://example.com/img.jpg', 'Test Caption');
      assert.strictEqual(result, 'container_123');

      const mockCall = (axios.post as any).mock.calls[0];
      assert.strictEqual(mockCall.arguments[0], 'https://graph.instagram.com/me/media');
      assert.deepStrictEqual(mockCall.arguments[1], {
        image_url: 'http://example.com/img.jpg',
        caption: 'Test Caption',
        access_token: 'mock_token'
      });
    });

    await t.test('should throw error when api call fails', async (t) => {
      t.mock.method(axios, 'post', async () => {
        throw new Error('API Error');
      });

      await assert.rejects(
        InstagramApiService.createMediaContainer('mock_token', 'http://example.com/img.jpg'),
        /Failed to create media container/
      );
    });
  });

  await t.test('publishMedia', async (t) => {
    await t.test('should publish media', async (t) => {
      t.mock.method(axios, 'post', async () => ({
        data: { id: 'published_123' }
      }));

      const result = await InstagramApiService.publishMedia('mock_token', 'container_123');
      assert.strictEqual(result, 'published_123');

      const mockCall = (axios.post as any).mock.calls[0];
      assert.strictEqual(mockCall.arguments[0], 'https://graph.instagram.com/me/media_publish');
      assert.deepStrictEqual(mockCall.arguments[1], {
        creation_id: 'container_123',
        access_token: 'mock_token'
      });
    });

    await t.test('should throw error when api call fails', async (t) => {
      t.mock.method(axios, 'post', async () => {
        throw new Error('API Error');
      });

      await assert.rejects(
        InstagramApiService.publishMedia('mock_token', 'container_123'),
        /Failed to publish media/
      );
    });
  });

  await t.test('postImage', async (t) => {
    await t.test('should post image successfully', async (t) => {
      // Mock createMediaContainer and publishMedia to verify flow
      t.mock.method(InstagramApiService, 'createMediaContainer', async () => 'container_123');
      t.mock.method(InstagramApiService, 'publishMedia', async () => 'published_123');

      const result = await InstagramApiService.postImage('mock_token', 'http://example.com/img.jpg', 'Test Caption');
      assert.strictEqual(result, 'published_123');

      const createCall = (InstagramApiService.createMediaContainer as any).mock.calls[0];
      assert.strictEqual(createCall.arguments[0], 'mock_token');
      assert.strictEqual(createCall.arguments[1], 'http://example.com/img.jpg');
      assert.strictEqual(createCall.arguments[2], 'Test Caption');

      const publishCall = (InstagramApiService.publishMedia as any).mock.calls[0];
      assert.strictEqual(publishCall.arguments[0], 'mock_token');
      assert.strictEqual(publishCall.arguments[1], 'container_123');
    });
  });
});
