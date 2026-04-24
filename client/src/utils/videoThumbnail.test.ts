import { test, describe } from 'node:test';
import assert from 'node:assert';
import { dataURLToBlob } from './videoThumbnail.ts';

describe('dataURLToBlob', () => {
  test('converts a standard data URL to a Blob', () => {
    // A simple 1x1 transparent PNG data URL
    const dataURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(dataURL);

    assert.strictEqual(blob.type, 'image/png');
    assert.strictEqual(blob.size, 67); // 67 bytes
  });

  test('falls back to image/jpeg if mime type is missing', () => {
    // Missing mime type
    const dataURL = 'data:;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(dataURL);

    assert.strictEqual(blob.type, 'image/jpeg');
    assert.strictEqual(blob.size, 67);
  });

  test('handles plain text encoded as base64', () => {
    // "Hello World" -> "SGVsbG8gV29ybGQ="
    const dataURL = 'data:text/plain;base64,SGVsbG8gV29ybGQ=';
    const blob = dataURLToBlob(dataURL);

    assert.strictEqual(blob.type, 'text/plain');
    assert.strictEqual(blob.size, 11);
  });
});
