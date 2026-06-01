import { test, mock, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { InstagramApiService } from './instagramApi.js';
import axios from 'axios';

describe('InstagramApiService', () => {
  let consoleErrorMock: any;

  beforeEach(() => {
    // Suppress console.error output during expected failure tests
    consoleErrorMock = mock.method(console, 'error', () => {});
  });

  afterEach(() => {
    mock.restoreAll();
  });

  test('publishMedia error handling', async () => {
    mock.method(axios, 'post', async () => {
      throw new Error('Simulated network failure');
    });

    await assert.rejects(
      () => InstagramApiService.publishMedia('mock-token', 'mock-creation-id'),
      (err: Error) => {
        assert.strictEqual(err.message, 'Failed to publish media');
        return true;
      }
    );
  });

  test('createMediaContainer error handling', async () => {
    mock.method(axios, 'post', async () => {
      throw new Error('Simulated network failure');
    });

    await assert.rejects(
      () => InstagramApiService.createMediaContainer('mock-token', 'mock-image-url', 'mock-caption'),
      (err: Error) => {
        assert.strictEqual(err.message, 'Failed to create media container');
        return true;
      }
    );
  });
});
