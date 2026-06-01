import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isUnauthorizedError } from './authUtils';

describe('isUnauthorizedError', () => {
  it('should return true for an exact match "401: Unauthorized"', () => {
    assert.equal(isUnauthorizedError(new Error('401: Unauthorized')), true);
  });

  it('should return true for a message with text between "401: " and "Unauthorized"', () => {
    assert.equal(isUnauthorizedError(new Error('401: User is Unauthorized')), true);
  });

  it('should return false for other HTTP errors (e.g., 404)', () => {
    assert.equal(isUnauthorizedError(new Error('404: Not found')), false);
  });

  it('should return false for server errors (e.g., 500)', () => {
    assert.equal(isUnauthorizedError(new Error('500: Internal Server Error')), false);
  });

  it('should return false if the colon is missing after 401', () => {
    assert.equal(isUnauthorizedError(new Error('401 Unauthorized')), false);
  });

  it('should return false if "401: " is not at the start of the message', () => {
    assert.equal(isUnauthorizedError(new Error('Error: 401: Unauthorized')), false);
  });

  it('should return false for an empty error message', () => {
    assert.equal(isUnauthorizedError(new Error('')), false);
  });
});
