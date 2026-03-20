import { test, describe } from 'node:test';
import assert from 'node:assert';
import { dataURLToBlob } from './videoThumbnail.ts';

describe('dataURLToBlob', () => {
  test('converts a valid PNG data URL to a Blob', () => {
    const pngDataURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(pngDataURL);

    assert.strictEqual(blob.type, 'image/png');
    assert.ok(blob instanceof Blob);
    assert.ok(blob.size > 0);
  });

  test('converts a valid JPEG data URL to a Blob', () => {
    // Using a simpler base64 string for a 1x1 black JPEG
    const jpegDataURL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=';
    const blob = dataURLToBlob(jpegDataURL);

    assert.strictEqual(blob.type, 'image/jpeg');
    assert.ok(blob.size > 0);
  });

  test('uses default MIME type when it cannot be matched', () => {
    const invalidMimeDataURL = 'data,SGVsbG8gd29ybGQ=';
    const blob = dataURLToBlob(invalidMimeDataURL);

    assert.strictEqual(blob.type, 'image/jpeg');
    assert.ok(blob.size > 0);
  });

  test('correctly decodes the base64 data', async () => {
    const textDataURL = 'data:text/plain;base64,SGVsbG8gd29ybGQ='; // "Hello world"
    const blob = dataURLToBlob(textDataURL);

    assert.strictEqual(blob.type, 'text/plain');
    const text = await blob.text();
    assert.strictEqual(text, 'Hello world');
  });
});
