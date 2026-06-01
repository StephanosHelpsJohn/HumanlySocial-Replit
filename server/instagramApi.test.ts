import { test, describe, mock, afterEach } from 'node:test';
import assert from 'node:assert';
import axios from 'axios';
import { InstagramApiService } from './instagramApi.js';

describe('InstagramApiService', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  describe('getMediaInsights', () => {
    test('should return an empty object on API error', async () => {
      // Mock axios.get to reject
      mock.method(axios, 'get', async () => {
        throw new Error('Simulated API Error');
      });

      const result = await InstagramApiService.getMediaInsights('test-media-id', 'test-access-token');

      assert.deepStrictEqual(result, {});
    });
  });
});
