import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert';
import axios from 'axios';
import { InstagramApiService } from './instagramApi';
import { storage } from './storage';

describe('InstagramApiService', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  test('getUserInfo returns user info on success', async () => {
    const axiosGetMock = mock.method(axios, 'get', async () => ({
      data: {
        id: '12345',
        username: 'testuser',
        account_type: 'BUSINESS',
        media_count: 42,
        followers_count: 1000,
        follows_count: 500
      }
    }));

    const result = await InstagramApiService.getUserInfo('test-token');

    assert.strictEqual(axiosGetMock.mock.calls.length, 1);
    const callArgs = axiosGetMock.mock.calls[0].arguments;
    assert.strictEqual(callArgs[0], 'https://graph.instagram.com/me');
    assert.deepStrictEqual(callArgs[1], {
      params: {
        fields: 'id,username,account_type,media_count,followers_count,follows_count',
        access_token: 'test-token'
      }
    });

    assert.deepStrictEqual(result, {
      id: '12345',
      username: 'testuser',
      account_type: 'BUSINESS',
      media_count: 42,
      followers_count: 1000,
      follows_count: 500
    });
  });

  test('getUserInfo throws an error on failure', async () => {
    mock.method(axios, 'get', async () => {
      throw new Error('Network error');
    });

    await assert.rejects(
      async () => {
        await InstagramApiService.getUserInfo('test-token');
      },
      (err: Error) => {
        assert.strictEqual(err.message, 'Failed to fetch Instagram user information');
        return true;
      }
    );
  });

  test('getAccountInsights returns empty object for PERSONAL account', async () => {
    mock.method(axios, 'get', async () => ({
      data: {
        account_type: 'PERSONAL'
      }
    }));

    const result = await InstagramApiService.getAccountInsights('test-token');
    assert.deepStrictEqual(result, {});
  });

  test('getAccountInsights fetches account and story insights', async () => {
    const axiosGetMock = mock.method(axios, 'get', async (url) => {
      if (url === 'https://graph.instagram.com/me') {
        return { data: { account_type: 'BUSINESS' } };
      }
      if (url === 'https://graph.instagram.com/me/insights') {
        return {
          data: {
            data: [
              { name: 'impressions', values: [{ value: 1000 }] },
              { name: 'reach', values: [{ value: 500 }] }
            ]
          }
        };
      }
      if (url === 'https://graph.instagram.com/me/stories') {
        return {
          data: {
            data: [
              { impressions: 100, exits: 10 },
              { impressions: 200, exits: 20 }
            ]
          }
        };
      }
      return { data: {} };
    });

    const result = await InstagramApiService.getAccountInsights('test-token');

    assert.deepStrictEqual(result.account_insights, {
      impressions: 1000,
      reach: 500
    });
    assert.deepStrictEqual(result.story_insights, {
      story_views: 300,
      story_exits: 30,
      story_completion_rate: 90
    });
  });

  test('getUserMedia returns media items', async () => {
    const mockMedia = [
      { id: '1', media_type: 'IMAGE', media_url: 'url1' },
      { id: '2', media_type: 'VIDEO', media_url: 'url2' }
    ];

    mock.method(axios, 'get', async () => ({
      data: { data: mockMedia }
    }));

    const result = await InstagramApiService.getUserMedia('test-token', 10);
    assert.deepStrictEqual(result, mockMedia);
  });

  test('getMediaInsights for IMAGE fetches basic metrics', async () => {
    const axiosGetMock = mock.method(axios, 'get', async () => ({
      data: {
        data: [
          { name: 'impressions', values: [{ value: 500 }] },
          { name: 'likes', values: [{ value: 100 }] }
        ]
      }
    }));

    const result = await InstagramApiService.getMediaInsights('media-1', 'test-token', 'IMAGE');

    assert.strictEqual(result.impressions, 500);
    assert.strictEqual(result.likes, 100);

    const callArgs = axiosGetMock.mock.calls[0].arguments;
    assert.ok(callArgs[1].params.metric.includes('impressions'));
    assert.ok(!callArgs[1].params.metric.includes('plays'));
  });

  test('getMediaInsights for VIDEO fetches extended metrics', async () => {
    const axiosGetMock = mock.method(axios, 'get', async () => ({
      data: {
        data: [
          { name: 'plays', values: [{ value: 1000 }] },
          { name: 'video_views', values: [{ value: 5000 }] }
        ]
      }
    }));

    const result = await InstagramApiService.getMediaInsights('media-1', 'test-token', 'VIDEO');

    assert.strictEqual(result.reel_plays, 1000);
    assert.strictEqual(result.reel_watch_time, 5000);

    const callArgs = axiosGetMock.mock.calls[0].arguments;
    assert.ok(callArgs[1].params.metric.includes('plays'));
    assert.ok(callArgs[1].params.metric.includes('video_views'));
  });

  test('getComprehensiveAnalytics calculates metrics correctly', async () => {
    mock.method(InstagramApiService, 'getUserInfo', async () => ({
      followers_count: 1000,
      follows_count: 500,
      media_count: 50
    }));

    mock.method(InstagramApiService, 'getAccountInsights', async () => ({
      account_insights: { profile_visits: 100, website_clicks: 50 },
      story_insights: { story_views: 300, story_completion_rate: 90 }
    }));

    mock.method(InstagramApiService, 'getUserMedia', async () => ([
      { id: '1', media_type: 'IMAGE', like_count: 10, comments_count: 5 },
      { id: '2', media_type: 'VIDEO', like_count: 20, comments_count: 10 }
    ]));

    mock.method(InstagramApiService, 'getMediaInsights', async (mediaId, token, mediaType) => {
      if (mediaType === 'VIDEO') {
        return { impressions: 1000, reach: 500, engagement: 50, reel_plays: 200, reel_watch_time: 1000 };
      }
      return { impressions: 500, reach: 250, engagement: 25 };
    });

    const result = await InstagramApiService.getComprehensiveAnalytics('test-token');

    assert.strictEqual(result.followers, 1000);
    assert.strictEqual(result.totalImpressions, 1500);
    assert.strictEqual(result.totalReach, 750);
    assert.strictEqual(result.totalEngagement, 75);
    assert.strictEqual(result.engagementRate, 7.5);
    assert.strictEqual(result.reelPlays, 200);
    assert.strictEqual(result.videoWatchTime, 1000);
    assert.strictEqual(result.averageImpressions, 750);
    assert.strictEqual(result.averageEngagement, 37.5);
    assert.strictEqual(result.topPerformingPosts.length, 2);
    assert.strictEqual(result.topPerformingPosts[0].id, '2'); // Video has more likes/comments
  });

  test('postImage creates container and publishes', async () => {
    const axiosPostMock = mock.method(axios, 'post', async (url) => {
      if (url === 'https://graph.instagram.com/me/media') {
        return { data: { id: 'container-id' } };
      }
      if (url === 'https://graph.instagram.com/me/media_publish') {
        return { data: { id: 'published-media-id' } };
      }
      return { data: {} };
    });

    const result = await InstagramApiService.postImage('test-token', 'image.jpg', 'Caption');

    assert.strictEqual(result, 'published-media-id');
    assert.strictEqual(axiosPostMock.mock.calls.length, 2);
  });

  test('validateAccessToken returns true for valid token', async () => {
    mock.method(InstagramApiService, 'getUserInfo', async () => ({}));
    const result = await InstagramApiService.validateAccessToken('valid-token');
    assert.strictEqual(result, true);
  });

  test('validateAccessToken returns false for invalid token', async () => {
    mock.method(InstagramApiService, 'getUserInfo', async () => {
      throw new Error('Invalid token');
    });
    const result = await InstagramApiService.validateAccessToken('invalid-token');
    assert.strictEqual(result, false);
  });

  test('refreshAccessToken calls endpoint and returns new token', async () => {
    mock.method(axios, 'get', async () => ({
      data: {
        access_token: 'new-token',
        expires_in: 3600
      }
    }));

    const result = await InstagramApiService.refreshAccessToken('old-token');
    assert.deepStrictEqual(result, {
      access_token: 'new-token',
      expires_in: 3600
    });
  });

  test('syncAccountData processes accounts and updates storage', async () => {
    const organizationId = 'org-1';

    const accounts = [
      { id: 'acc-1', isActive: true, accessToken: 'token-1', username: 'old-name' },
      { id: 'acc-2', isActive: false, accessToken: 'token-2' }
    ];

    mock.method(storage, 'getInstagramAccountsByOrganization', async () => accounts);
    const updateAccountMock = mock.method(storage, 'updateInstagramAccount', async () => {});
    const createMetricMock = mock.method(storage, 'createAnalyticsMetric', async () => {});

    mock.method(InstagramApiService, 'validateAccessToken', async () => true);
    mock.method(InstagramApiService, 'getComprehensiveAnalytics', async () => ({
      username: 'new-name',
      followers: 100,
      following: 50,
      posts: 10,
      totalImpressions: 1000,
      totalReach: 500,
      totalEngagement: 50,
      engagementRate: 5,
      profileVisits: 10,
      websiteClicks: 5,
      storyViews: 100,
      storyCompletionRate: 80,
      reelPlays: 500,
      videoWatchTime: 2000,
      followerGrowthRate: 2,
      averageImpressions: 100,
      averageEngagement: 5,
      topPerformingPosts: [],
      lastSyncTime: '2023-01-01T00:00:00.000Z'
    }));

    await InstagramApiService.syncAccountData(organizationId);

    // Should only update active account
    assert.strictEqual(updateAccountMock.mock.calls.length, 1);
    assert.strictEqual(updateAccountMock.mock.calls[0].arguments[0], 'acc-1');
    assert.deepStrictEqual(updateAccountMock.mock.calls[0].arguments[1], { username: 'new-name' });

    // Should create metric for active account
    assert.strictEqual(createMetricMock.mock.calls.length, 1);
    const metricArgs = createMetricMock.mock.calls[0].arguments[0];
    assert.strictEqual(metricArgs.organizationId, 'org-1');
    assert.strictEqual(metricArgs.instagramAccountId, 'acc-1');
    assert.strictEqual(metricArgs.followers, 100);
  });

  test('syncAccountData sets account inactive if token is invalid', async () => {
    const organizationId = 'org-1';
    const accounts = [
      { id: 'acc-1', isActive: true, accessToken: 'invalid-token', username: 'test' }
    ];

    mock.method(storage, 'getInstagramAccountsByOrganization', async () => accounts);
    const updateAccountMock = mock.method(storage, 'updateInstagramAccount', async () => {});
    const createMetricMock = mock.method(storage, 'createAnalyticsMetric', async () => {});

    mock.method(InstagramApiService, 'validateAccessToken', async () => false);

    await InstagramApiService.syncAccountData(organizationId);

    // Should update active account to inactive
    assert.strictEqual(updateAccountMock.mock.calls.length, 1);
    assert.strictEqual(updateAccountMock.mock.calls[0].arguments[0], 'acc-1');
    assert.deepStrictEqual(updateAccountMock.mock.calls[0].arguments[1], { isActive: false });

    // Should not create metrics
    assert.strictEqual(createMetricMock.mock.calls.length, 0);
  });
});
