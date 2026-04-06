import { test, describe } from 'node:test';
import assert from 'node:assert';
import { isUnauthorizedError } from './authUtils.ts';

describe('isUnauthorizedError', () => {
  test('returns true for exact "Unauthorized" message', () => {
    const error = new Error('Unauthorized');
    assert.strictEqual(isUnauthorizedError(error), true);
  });

  test('returns true for messages containing "401"', () => {
    const error = new Error('Error 401: Something went wrong');
    assert.strictEqual(isUnauthorizedError(error), true);
  });

  test('returns true for exact "401" message', () => {
    const error = new Error('401');
    assert.strictEqual(isUnauthorizedError(error), true);
  });

  test('returns false for generic errors without "401" or "Unauthorized"', () => {
    const error = new Error('Not Found');
    assert.strictEqual(isUnauthorizedError(error), false);
  });

  test('returns false for messages containing "unauthorized" (case-sensitive mismatch)', () => {
    const error = new Error('unauthorized access');
    assert.strictEqual(isUnauthorizedError(error), false);
  });
});
