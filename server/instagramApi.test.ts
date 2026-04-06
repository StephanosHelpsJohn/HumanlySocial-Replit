import './setupEnv.ts';
import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import * as assert from 'node:assert';
import axios from 'axios';
import { InstagramApiService } from './instagramApi.ts';

describe('InstagramApiService', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  afterEach(() => {
    mock.restoreAll();
  });

  describe('getUserInfo', () => {
    test('should return user info on successful API call', async () => {
      const mockResponse = {
        data: {
          id: '12345',
          username: 'testuser',
          account_type: 'BUSINESS',
          media_count: 42,
          followers_count: 100,
          follows_count: 50
        }
      };

      // Mock axios.get to return successful response
      mock.method(axios, 'get', () => Promise.resolve(mockResponse));

      const userInfo = await InstagramApiService.getUserInfo('valid_token');

      assert.deepStrictEqual(userInfo, mockResponse.data);
    });

    test('should throw an error if the API call fails (error path)', async () => {
      // Suppress console.error during the expected error test
      mock.method(console, 'error', () => {});

      // Mock axios.get to reject with a network error
      mock.method(axios, 'get', () => Promise.reject(new Error('Network error')));

      await assert.rejects(
        () => InstagramApiService.getUserInfo('fake_token'),
        (err: Error) => err.message === 'Failed to fetch Instagram user information'
      );
    });
  });

  describe('getProfile', () => {
    test('should return profile data on successful fetch', async () => {
      const apiService = new InstagramApiService('valid_token');
      const mockData = { id: '123', username: 'test_profile' };

      // Mock global fetch to return ok response
      mock.method(global, 'fetch', () => Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockData)
      }));

      const profile = await apiService.getProfile();
      assert.deepStrictEqual(profile, mockData);
    });

    test('should throw an error on non-200 response (error path)', async () => {
      const apiService = new InstagramApiService('fake_token');

      // Suppress console.error during expected error test
      mock.method(console, 'error', () => {});

      // Mock global fetch to return non-200 response
      mock.method(global, 'fetch', () => Promise.resolve({
        ok: false,
        statusText: 'Unauthorized'
      }));

      await assert.rejects(
        () => apiService.getProfile(),
        (err: Error) => err.message === 'API Error: Unauthorized'
      );
    });

    test('should throw an error if fetch fails completely (error path)', async () => {
      const apiService = new InstagramApiService('fake_token');

      // Suppress console.error during expected error test
      mock.method(console, 'error', () => {});

      // Mock global fetch to reject
      mock.method(global, 'fetch', () => Promise.reject(new Error('Network failure')));

      await assert.rejects(
        () => apiService.getProfile(),
        (err: Error) => err.message === 'Network failure'
      );
    });
  });
});
