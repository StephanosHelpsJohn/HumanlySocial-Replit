import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { dataURLToBlob } from './videoThumbnail.ts';

describe('dataURLToBlob', () => {
  it('should correctly convert a PNG data URL to a Blob', () => {
    // 1x1 transparent PNG
    const dataURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(dataURL);

    assert.strictEqual(blob instanceof Blob, true, 'Result should be an instance of Blob');
    assert.strictEqual(blob.type, 'image/png', 'Blob type should match the data URL mime type');
    assert.strictEqual(blob.size, 67, 'Blob size should match the decoded base64 payload size');
  });

  it('should correctly convert a JPEG data URL to a Blob', () => {
    // Small valid base64 payload pretending to be JPEG
    const dataURL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
    const blob = dataURLToBlob(dataURL);

    assert.strictEqual(blob instanceof Blob, true, 'Result should be an instance of Blob');
    assert.strictEqual(blob.type, 'image/jpeg', 'Blob type should match the data URL mime type');
    assert.strictEqual(blob.size, 134, 'Blob size should match the decoded base64 payload size');
  });

  it('should default to image/jpeg if no MIME type is provided', () => {
    // Missing MIME type, defaults to 'image/jpeg' in the implementation
    const dataURL = 'data:;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
    const blob = dataURLToBlob(dataURL);

    assert.strictEqual(blob instanceof Blob, true, 'Result should be an instance of Blob');
    assert.strictEqual(blob.type, 'image/jpeg', 'Blob type should default to image/jpeg');
    assert.strictEqual(blob.size, 67, 'Blob size should match the decoded base64 payload size');
  });
});
