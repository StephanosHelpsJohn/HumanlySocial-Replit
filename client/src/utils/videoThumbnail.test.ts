import { test, describe, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert';
import { JSDOM } from 'jsdom';
import { generateVideoThumbnail } from './videoThumbnail.js';

describe('generateVideoThumbnail', () => {
  let originalDocument: Document;
  let originalURL: typeof URL;
  let dom: JSDOM;

  beforeEach(() => {
    originalDocument = global.document;
    originalURL = global.URL;

    // Set up jsdom
    dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
    global.document = dom.window.document as unknown as Document;

    // Polyfill URL methods not implemented in jsdom
    global.URL.createObjectURL = () => 'blob:http://localhost/mock-uuid';
    global.URL.revokeObjectURL = () => {};

    // Note: since node doesn't have a native File, we polyfill it for the test
    if (typeof global.File === 'undefined') {
      (global as any).File = class File {
        constructor(public parts: any[], public name: string, public options: any) {}
      };
    }
  });

  afterEach(() => {
    global.document = originalDocument;
    global.URL = originalURL;
    dom.window.close();
  });

  test('successfully generates a thumbnail', async () => {
    // Mock getContext since jsdom doesn't support canvas out of the box without the 'canvas' package
    const originalGetContext = dom.window.HTMLCanvasElement.prototype.getContext;
    dom.window.HTMLCanvasElement.prototype.getContext = function(contextId: string, options?: any) {
      if (contextId === '2d') {
        return {
          drawImage: () => {},
        } as any;
      }
      return null;
    };

    const originalToDataURL = dom.window.HTMLCanvasElement.prototype.toDataURL;
    dom.window.HTMLCanvasElement.prototype.toDataURL = function(type?: string, quality?: any) {
      return `data:${type || 'image/png'};base64,mockdata`;
    };

    // Mock video element behavior
    const originalLoad = dom.window.HTMLVideoElement.prototype.load;
    dom.window.HTMLVideoElement.prototype.load = function() {
      // Simulate metadata loading asynchronously to allow listeners to attach
      setTimeout(() => {
        Object.defineProperty(this, 'videoWidth', { value: 1920, configurable: true });
        Object.defineProperty(this, 'videoHeight', { value: 1080, configurable: true });
        Object.defineProperty(this, 'duration', { value: 10, configurable: true });

        const loadedMetadataEvent = new dom.window.Event('loadedmetadata');
        this.dispatchEvent(loadedMetadataEvent);
      }, 0);

      // When currentTime changes, simulate seeked event
      let currentCurrentTime = 0;
      Object.defineProperty(this, 'currentTime', {
        get() { return currentCurrentTime; },
        set(val: number) {
          currentCurrentTime = val;
          setTimeout(() => {
            const seekedEvent = new dom.window.Event('seeked');
            this.dispatchEvent(seekedEvent);
          }, 0);
        },
        configurable: true
      });
    };

    const dummyFile = new File([''], 'test.mp4', { type: 'video/mp4' });
    const result = await generateVideoThumbnail(dummyFile, 5);

    assert.strictEqual(result, 'data:image/jpeg;base64,mockdata');

    // Cleanup
    dom.window.HTMLCanvasElement.prototype.getContext = originalGetContext;
    dom.window.HTMLCanvasElement.prototype.toDataURL = originalToDataURL;
    dom.window.HTMLVideoElement.prototype.load = originalLoad;
  });

  test('rejects when canvas context is unavailable', async () => {
    const originalGetContext = dom.window.HTMLCanvasElement.prototype.getContext;
    dom.window.HTMLCanvasElement.prototype.getContext = function(contextId: string, options?: any) {
      return null;
    };

    const dummyFile = new File([''], 'test.mp4', { type: 'video/mp4' });

    await assert.rejects(
      async () => generateVideoThumbnail(dummyFile),
      (err: Error) => err.message === 'Could not get canvas context'
    );

    dom.window.HTMLCanvasElement.prototype.getContext = originalGetContext;
  });

  test('rejects when video fails to load', async () => {
    const originalGetContext = dom.window.HTMLCanvasElement.prototype.getContext;
    dom.window.HTMLCanvasElement.prototype.getContext = function(contextId: string, options?: any) {
      if (contextId === '2d') {
        return {
          drawImage: () => {},
        } as any;
      }
      return null;
    };

    const originalLoad = dom.window.HTMLVideoElement.prototype.load;
    dom.window.HTMLVideoElement.prototype.load = function() {
      setTimeout(() => {
        const errorEvent = new dom.window.Event('error');
        this.dispatchEvent(errorEvent);
      }, 0);
    };

    const dummyFile = new File([''], 'test.mp4', { type: 'video/mp4' });

    await assert.rejects(
      async () => generateVideoThumbnail(dummyFile),
      (err: Error) => err.message === 'Failed to load video'
    );

    dom.window.HTMLCanvasElement.prototype.getContext = originalGetContext;
    dom.window.HTMLVideoElement.prototype.load = originalLoad;
  });
});
