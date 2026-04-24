import { describe, it, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { JSDOM } from 'jsdom';
import { generateVideoThumbnail, dataURLToBlob } from './videoThumbnail.ts';

// Setup JSDOM
let dom: JSDOM;
let originalCreateElement: typeof document.createElement;

beforeEach(() => {
  dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost' });
  global.window = dom.window as any;
  global.document = dom.window.document as any;
  global.HTMLVideoElement = dom.window.HTMLVideoElement;
  global.HTMLCanvasElement = dom.window.HTMLCanvasElement;
  global.File = dom.window.File;
  global.Blob = dom.window.Blob;

  // Polyfill URL methods
  global.URL.createObjectURL = mock.fn(() => 'blob:mock-url');
  global.URL.revokeObjectURL = mock.fn();

  originalCreateElement = document.createElement.bind(document);
});

afterEach(() => {
  mock.restoreAll();
});

describe('generateVideoThumbnail', () => {
  it('should resolve with a thumbnail data URL successfully', async () => {
    // Mock createElement to intercept video and canvas creation
    mock.method(document, 'createElement', (tagName: string) => {
      const el = originalCreateElement(tagName as any);

      if (tagName === 'canvas') {
        const mockContext = {
          drawImage: mock.fn(),
        };
        // @ts-ignore
        mock.method(el, 'getContext', () => mockContext);
        mock.method(el, 'toDataURL', () => 'data:image/jpeg;base64,mockdata');
      } else if (tagName === 'video') {
        // Need to simulate properties and methods
        Object.defineProperty(el, 'videoWidth', { value: 1920 });
        Object.defineProperty(el, 'videoHeight', { value: 1080 });
        Object.defineProperty(el, 'duration', { value: 10 });

        // Mock load() to dispatch loadedmetadata
        mock.method(el, 'load', function(this: HTMLVideoElement) {
          setTimeout(() => {
            this.dispatchEvent(new dom.window.Event('loadedmetadata'));
            // Setting currentTime normally triggers seeked
            setTimeout(() => {
               this.dispatchEvent(new dom.window.Event('seeked'));
            }, 10);
          }, 10);
        });
      }
      return el;
    });

    const file = new File([''], 'test.mp4', { type: 'video/mp4' });
    const result = await generateVideoThumbnail(file, 2);

    assert.strictEqual(result, 'data:image/jpeg;base64,mockdata');
    assert.strictEqual((global.URL.createObjectURL as any).mock.callCount(), 1);
    assert.strictEqual((global.URL.revokeObjectURL as any).mock.callCount(), 1);
  });

  it('should reject if canvas context cannot be acquired', async () => {
    mock.method(document, 'createElement', (tagName: string) => {
      const el = originalCreateElement(tagName as any);
      if (tagName === 'canvas') {
        mock.method(el, 'getContext', () => null);
      }
      return el;
    });

    const file = new File([''], 'test.mp4', { type: 'video/mp4' });
    await assert.rejects(
      generateVideoThumbnail(file),
      /Could not get canvas context/
    );
  });

  it('should reject if video loading fails', async () => {
    mock.method(document, 'createElement', (tagName: string) => {
      const el = originalCreateElement(tagName as any);
      if (tagName === 'canvas') {
        const mockContext = { drawImage: mock.fn() };
        // @ts-ignore
        mock.method(el, 'getContext', () => mockContext);
      } else if (tagName === 'video') {
        mock.method(el, 'load', function(this: HTMLVideoElement) {
          setTimeout(() => {
            this.dispatchEvent(new dom.window.Event('error'));
          }, 10);
        });
      }
      return el;
    });

    const file = new File([''], 'test.mp4', { type: 'video/mp4' });
    await assert.rejects(
      generateVideoThumbnail(file),
      /Failed to load video/
    );
  });
});

describe('dataURLToBlob', () => {
  it('should convert a data URL to a Blob successfully', () => {
    const dataURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const blob = dataURLToBlob(dataURL);

    assert.ok(blob instanceof Blob);
    assert.strictEqual(blob.type, 'image/png');
    assert.strictEqual(blob.size, 68); // length of the decoded binary string
  });

  it('should default to image/jpeg if mime type is not present', () => {
    // Missing the mime type part before base64
    const dataURL = 'data:;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const blob = dataURLToBlob(dataURL);

    assert.ok(blob instanceof Blob);
    assert.strictEqual(blob.type, 'image/jpeg');
    assert.strictEqual(blob.size, 68);
  });
});
