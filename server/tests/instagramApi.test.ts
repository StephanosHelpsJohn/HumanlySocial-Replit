import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert';
import axios from 'axios';
import { InstagramApiService } from '../instagramApi.ts';

describe('InstagramApiService', () => {
  beforeEach(() => {
    mock.restoreAll();
    // Suppress console.error logs to keep test output clean for expected errors
    mock.method(console, 'error', () => {});
    mock.method(console, 'warn', () => {});
  });

  afterEach(() => {
    mock.restoreAll();
  });

  describe('getUserInfo', () => {
    test('successfully fetches user info', async () => {
      const mockData = {
        id: '12345',
        username: 'testuser',
        account_type: 'BUSINESS',
        media_count: 10,
        followers_count: 100,
        follows_count: 50,
      };

      mock.method(axios, 'get', async () => ({ data: mockData }));

      const result = await InstagramApiService.getUserInfo('fake-token');

      assert.deepStrictEqual(result, mockData);

      const calls = (axios.get as any).mock.calls;
      assert.strictEqual(calls.length, 1);
      assert.strictEqual(calls[0].arguments[0], 'https://graph.instagram.com/me');
      assert.deepStrictEqual(calls[0].arguments[1].params, {
        fields: 'id,username,account_type,media_count,followers_count,follows_count',
        access_token: 'fake-token'
      });
    });

    test('throws error on failure', async () => {
      mock.method(axios, 'get', async () => {
        throw new Error('Network error');
      });

      await assert.rejects(
        async () => {
          await InstagramApiService.getUserInfo('fake-token');
        },
        {
          message: 'Failed to fetch Instagram user information'
        }
      );
    });
  });

  describe('getAccountInsights', () => {
    test('successfully fetches account and story insights', async () => {
      // getAccountInsights calls getUserInfo first.
      mock.method(InstagramApiService, 'getUserInfo', async () => ({
        id: '12345',
        username: 'testuser',
        account_type: 'BUSINESS',
        media_count: 10
      }));

      mock.method(axios, 'get', async (url: string) => {
        if (url.includes('/stories')) {
          return {
            data: {
              data: [
                { id: '1', impressions: 10, exits: 2 },
                { id: '2', impressions: 20, exits: 4 }
              ]
            }
          };
        }
        // Base account insights
        return {
          data: {
            data: [
              { name: 'profile_visits', values: [{ value: 50 }] },
              { name: 'reach', values: [{ value: 100 }] }
            ]
          }
        };
      });

      const result = await InstagramApiService.getAccountInsights('fake-token', 'day');

      assert.deepStrictEqual(result.account_insights, {
        profile_visits: 50,
        reach: 100
      });

      assert.deepStrictEqual(result.story_insights, {
        story_views: 30,
        story_exits: 6,
        story_completion_rate: ((30 - 6) / 30) * 100
      });
    });

    test('returns empty insights on failure', async () => {
      mock.method(InstagramApiService, 'getUserInfo', async () => ({
        id: '12345',
        username: 'testuser',
        account_type: 'BUSINESS',
        media_count: 10
      }));
      mock.method(axios, 'get', async () => {
        throw new Error('Network error');
      });

      const result = await InstagramApiService.getAccountInsights('fake-token');
      assert.deepStrictEqual(result, {});
    });

    test('returns empty insights for PERSONAL account', async () => {
      mock.method(InstagramApiService, 'getUserInfo', async () => ({
        id: '12345',
        username: 'testuser',
        account_type: 'PERSONAL',
        media_count: 10
      }));

      const getSpy = mock.method(axios, 'get', async () => ({}));

      const result = await InstagramApiService.getAccountInsights('fake-token');
      assert.deepStrictEqual(result, {});
      assert.strictEqual(getSpy.mock.callCount(), 0);
    });
  });

  describe('getUserMedia', () => {
    test('successfully fetches user media', async () => {
      const mockMedia = [
        { id: 'm1', media_type: 'IMAGE', media_url: 'http://img1.jpg', permalink: 'p1', timestamp: '123' }
      ];

      mock.method(axios, 'get', async () => ({
        data: { data: mockMedia }
      }));

      const result = await InstagramApiService.getUserMedia('fake-token', 10);
      assert.deepStrictEqual(result, mockMedia);

      const calls = (axios.get as any).mock.calls;
      assert.strictEqual(calls.length, 1);
      assert.strictEqual(calls[0].arguments[1].params.limit, 10);
    });

    test('throws error on failure', async () => {
      mock.method(axios, 'get', async () => {
        throw new Error('Network error');
      });

      await assert.rejects(
        async () => {
          await InstagramApiService.getUserMedia('fake-token');
        },
        {
          message: 'Failed to fetch Instagram media'
        }
      );
    });
  });

  describe('getMediaInsights', () => {
    test('fetches IMAGE insights', async () => {
      mock.method(axios, 'get', async () => ({
        data: {
          data: [
            { name: 'likes', values: [{ value: 15 }] },
            { name: 'impressions', values: [{ value: 150 }] }
          ]
        }
      }));

      const result = await InstagramApiService.getMediaInsights('media1', 'fake-token', 'IMAGE');

      assert.deepStrictEqual(result, {
        likes: 15,
        impressions: 150
      });

      const calls = (axios.get as any).mock.calls;
      assert.strictEqual(calls[0].arguments[1].params.metric, 'impressions,reach,engagement,likes,comments,shares,saves');
    });

    test('fetches VIDEO insights with additional metrics', async () => {
      mock.method(axios, 'get', async () => ({
        data: {
          data: [
            { name: 'plays', values: [{ value: 1000 }] },
            { name: 'video_views', values: [{ value: 5000 }] },
            { name: 'likes', values: [{ value: 10 }] }
          ]
        }
      }));

      const result = await InstagramApiService.getMediaInsights('media1', 'fake-token', 'VIDEO');

      assert.deepStrictEqual(result, {
        reel_plays: 1000,
        reel_watch_time: 5000,
        likes: 10
      });

      const calls = (axios.get as any).mock.calls;
      assert.strictEqual(calls[0].arguments[1].params.metric, 'impressions,reach,engagement,likes,comments,shares,saves,plays,video_views,total_interactions');
    });

    test('returns empty object on failure', async () => {
      mock.method(axios, 'get', async () => {
        throw new Error('Network error');
      });

      const result = await InstagramApiService.getMediaInsights('media1', 'fake-token');
      assert.deepStrictEqual(result, {});
    });
  });

  describe('getComprehensiveAnalytics', () => {
    test('calculates correct aggregates across user, account, and media data', async () => {
      mock.method(InstagramApiService, 'getUserInfo', async () => ({
        followers_count: 1000,
        follows_count: 500,
        media_count: 50
      }));

      mock.method(InstagramApiService, 'getAccountInsights', async () => ({
        account_insights: { profile_visits: 100, website_clicks: 10 },
        story_insights: { story_views: 200, story_completion_rate: 80 }
      }));

      mock.method(InstagramApiService, 'getUserMedia', async () => ([
        { id: '1', media_type: 'IMAGE', like_count: 10, comments_count: 5 },
        { id: '2', media_type: 'VIDEO', like_count: 20, comments_count: 10 }
      ]));

      mock.method(InstagramApiService, 'getMediaInsights', async (id: string) => {
        if (id === '1') {
          return { impressions: 100, reach: 80, engagement: 15 };
        } else {
          return { impressions: 200, reach: 150, engagement: 30, reel_plays: 500, reel_watch_time: 1000 };
        }
      });

      const result = await InstagramApiService.getComprehensiveAnalytics('fake-token');

      assert.strictEqual(result.followers, 1000);
      assert.strictEqual(result.totalImpressions, 300); // 100 + 200
      assert.strictEqual(result.totalReach, 230); // 80 + 150
      assert.strictEqual(result.totalEngagement, 45); // 15 + 30

      // Calculate engagement rate: (totalEngagement / followers) * 100
      // (45 / 1000) * 100 = 4.5
      assert.strictEqual(result.engagementRate, 4.5);

      assert.strictEqual(result.reelPlays, 500);
      assert.strictEqual(result.videoWatchTime, 1000);
      assert.strictEqual(result.profileVisits, 100);
      assert.strictEqual(result.storyViews, 200);

      assert.strictEqual(result.averageImpressions, 150); // 300 / 2
      assert.strictEqual(result.averageEngagement, 22.5); // 45 / 2

      assert.strictEqual(result.topPerformingPosts.length, 2);
    });
  });

  describe('Media Posting Methods', () => {
    test('createMediaContainer successfully', async () => {
      mock.method(axios, 'post', async () => ({ data: { id: 'container-id' } }));

      const id = await InstagramApiService.createMediaContainer('token', 'http://img.jpg', 'caption');
      assert.strictEqual(id, 'container-id');

      const calls = (axios.post as any).mock.calls;
      assert.strictEqual(calls[0].arguments[0], 'https://graph.instagram.com/me/media');
      assert.deepStrictEqual(calls[0].arguments[1], {
        image_url: 'http://img.jpg',
        caption: 'caption',
        access_token: 'token'
      });
    });

    test('publishMedia successfully', async () => {
      mock.method(axios, 'post', async () => ({ data: { id: 'published-id' } }));

      const id = await InstagramApiService.publishMedia('token', 'container-id');
      assert.strictEqual(id, 'published-id');
    });

    test('postImage completes full flow', async () => {
      mock.method(InstagramApiService, 'createMediaContainer', async () => 'container-id');
      mock.method(InstagramApiService, 'publishMedia', async () => 'published-id');

      const result = await InstagramApiService.postImage('token', 'http://img.jpg', 'caption');
      assert.strictEqual(result, 'published-id');
    });
  });

  describe('Token Methods', () => {
    test('refreshAccessToken returns new token info', async () => {
      mock.method(axios, 'get', async () => ({
        data: { access_token: 'new-token', expires_in: 3600 }
      }));

      const result = await InstagramApiService.refreshAccessToken('old-token');
      assert.deepStrictEqual(result, { access_token: 'new-token', expires_in: 3600 });
    });

    test('validateAccessToken returns true on success', async () => {
      mock.method(InstagramApiService, 'getUserInfo', async () => ({ id: '123' }));
      const result = await InstagramApiService.validateAccessToken('valid-token');
      assert.strictEqual(result, true);
    });

    test('validateAccessToken returns false on failure', async () => {
      mock.method(InstagramApiService, 'getUserInfo', async () => {
        throw new Error('Invalid token');
      });
      const result = await InstagramApiService.validateAccessToken('invalid-token');
      assert.strictEqual(result, false);
    });
  });
});
