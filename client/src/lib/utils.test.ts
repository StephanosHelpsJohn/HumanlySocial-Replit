import { test, describe } from 'node:test';
import * as assert from 'node:assert';
import { cn } from './utils.ts';

describe('utils - cn function', () => {
  test('merges basic classes', () => {
    assert.strictEqual(cn('px-2 py-1', 'bg-red-500'), 'px-2 py-1 bg-red-500');
  });

  test('merges classes conditionally using objects', () => {
    assert.strictEqual(cn('px-2', { 'bg-red-500': true, 'text-white': false }), 'px-2 bg-red-500');
  });

  test('overrides tailwind classes', () => {
    assert.strictEqual(cn('p-4', 'p-8'), 'p-8');
    assert.strictEqual(cn('px-2 py-1', 'p-4'), 'p-4');
  });

  test('ignores falsy values', () => {
    assert.strictEqual(cn('p-4', undefined, null, false, 'text-center', ''), 'p-4 text-center');
  });

  test('handles arrays of classes', () => {
    assert.strictEqual(cn(['p-4', 'bg-blue-500']), 'p-4 bg-blue-500');
  });
});
