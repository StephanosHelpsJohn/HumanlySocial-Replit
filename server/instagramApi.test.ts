import { describe, it, mock, afterEach } from 'node:test';
import assert from 'node:assert';
import axios from 'axios';
import { InstagramApiService } from './instagramApi.ts';

describe('InstagramApiService', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  describe('getUserProfile', () => {
    it('should fetch user profile successfully', async () => {
      const mockData = {
        name: 'Test User',
        profile_picture_url: 'https://example.com/pic.jpg',
        followers_count: 100,
        follows_count: 50
      };

      mock.method(axios, 'get', async () => {
        return { data: mockData };
      });

      const result = await InstagramApiService.getUserProfile('mock-token');
      assert.deepStrictEqual(result, {
        name: 'Test User',
        profilePictureUrl: 'https://example.com/pic.jpg',
        followersCount: 100,
        followsCount: 50
      });
    });

    it('should throw an error when API request fails', async () => {
      const expectedError = new Error('API Error');
      mock.method(axios, 'get', async () => {
        throw expectedError;
      });

      await assert.rejects(
        () => InstagramApiService.getUserProfile('mock-token'),
        (err: Error) => err === expectedError
      );
    });
  });

  describe('getUserInfo', () => {
    it('should fetch user info successfully', async () => {
      const mockData = {
        id: '123',
        username: 'testuser',
        account_type: 'BUSINESS',
        media_count: 10,
        followers_count: 100,
        follows_count: 50
      };

      mock.method(axios, 'get', async () => {
        return { data: mockData };
      });

      const result = await InstagramApiService.getUserInfo('mock-token');
      assert.deepStrictEqual(result, mockData);
    });

    it('should throw an error when API request fails', async () => {
      mock.method(axios, 'get', async () => {
        throw new Error('API Error');
      });

      await assert.rejects(
        () => InstagramApiService.getUserInfo('mock-token'),
        (err: Error) => err.message === 'Failed to fetch Instagram user information'
      );
    });
  });
});