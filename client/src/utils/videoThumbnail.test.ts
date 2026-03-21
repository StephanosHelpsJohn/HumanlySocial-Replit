import test from 'node:test';
import assert from 'node:assert';
import { dataURLToBlob } from './videoThumbnail.ts';

test('dataURLToBlob', async (t) => {
  await t.test('converts PNG data URL to Blob', () => {
    const pngDataURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(pngDataURL);
    assert.ok(blob instanceof Blob, 'Result should be a Blob');
    assert.strictEqual(blob.type, 'image/png');
  });

  await t.test('converts JPEG data URL to Blob', () => {
    const jpegDataURL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAAAAAAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AP//Z';
    const blob = dataURLToBlob(jpegDataURL);
    assert.ok(blob instanceof Blob, 'Result should be a Blob');
    assert.strictEqual(blob.type, 'image/jpeg');
  });

  await t.test('defaults to image/jpeg if MIME type is missing', () => {
    const noMimeDataURL = 'data:;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(noMimeDataURL);
    assert.strictEqual(blob.type, 'image/jpeg');
  });

  await t.test('handles missing semicolon in MIME type', () => {
    const noSemicolonDataURL = 'data:image/pngbase64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(noSemicolonDataURL);
    // Current implementation defaults to image/jpeg if it can't match /:(.*?);/
    assert.strictEqual(blob.type, 'image/jpeg');
  });

  await t.test('handles malformed data URL (no comma)', () => {
    const malformedDataURL = 'data:image/png;base64;iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
    // This will likely throw because arr[1] is undefined
    assert.throws(() => dataURLToBlob(malformedDataURL));
  });

  await t.test('handles invalid base64 characters', () => {
    const invalidBase64 = 'data:image/png;base64,!!!';
    assert.throws(() => dataURLToBlob(invalidBase64));
  });
});
