import { test } from 'node:test';
import * as assert from 'node:assert';
import { isUnauthorizedError } from './authUtils.ts';

test('isUnauthorizedError returns true for "Unauthorized"', () => {
  const error = new Error('Unauthorized');
  assert.strictEqual(isUnauthorizedError(error), true);
});

test('isUnauthorizedError returns true for "401"', () => {
  const error = new Error('401');
  assert.strictEqual(isUnauthorizedError(error), true);
});

test('isUnauthorizedError returns true for errors containing "401"', () => {
  const error = new Error('Error 401: Forbidden');
  assert.strictEqual(isUnauthorizedError(error), true);
});

test('isUnauthorizedError returns false for "403: Forbidden"', () => {
  const error = new Error('403: Forbidden');
  assert.strictEqual(isUnauthorizedError(error), false);
});

test('isUnauthorizedError returns false for "Some other error"', () => {
  const error = new Error('Some other error');
  assert.strictEqual(isUnauthorizedError(error), false);
});
