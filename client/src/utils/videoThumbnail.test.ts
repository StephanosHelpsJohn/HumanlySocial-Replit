import test, { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { generateVideoThumbnail, dataURLToBlob } from './videoThumbnail.ts';

describe('videoThumbnail utilities', () => {
  describe('generateVideoThumbnail', () => {
    let originalDocument: any;
    let originalURL: any;

    beforeEach(() => {
      originalDocument = global.document;
      originalURL = global.URL;
    });

    afterEach(() => {
      global.document = originalDocument;
      global.URL = originalURL;
    });

    const createMockEnvironment = (options: {
      canvasContext?: any;
      videoError?: boolean;
    } = {}) => {
      const mockCanvasContext = options.canvasContext !== undefined ? options.canvasContext : {
        drawImage: () => {},
      };

      const mockCanvas = {
        getContext: (type: string) => {
          if (type === '2d') return mockCanvasContext;
          return null;
        },
        width: 0,
        height: 0,
        toDataURL: (type: string, quality: number) => {
          return `data:${type};base64,mockbase64data`;
        }
      };

      const mockVideo = {
        videoWidth: 1920,
        videoHeight: 1080,
        duration: 10,
        currentTime: 0,
        src: '',
        listeners: {} as Record<string, Function>,
        addEventListener: function(event: string, callback: Function) {
          this.listeners[event] = callback;
        },
        load: function() {
          // simulate async loading
          setTimeout(() => {
            if (options.videoError) {
              if (this.listeners['error']) {
                this.listeners['error']();
              }
            } else {
              if (this.listeners['loadedmetadata']) {
                this.listeners['loadedmetadata']();
              }
              if (this.listeners['seeked']) {
                this.listeners['seeked']();
              }
            }
          }, 10);
        }
      };

      global.document = {
        createElement: (tag: string) => {
          if (tag === 'video') return mockVideo;
          if (tag === 'canvas') return mockCanvas;
          return {};
        }
      } as any;

      global.URL = {
        createObjectURL: () => 'blob:mock-url',
        revokeObjectURL: () => {}
      } as any;

      return { mockVideo, mockCanvas };
    };

    it('generates video thumbnail successfully', async () => {
      const { mockVideo, mockCanvas } = createMockEnvironment();

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });
      const result = await generateVideoThumbnail(file, 2);

      assert.strictEqual(result, 'data:image/jpeg;base64,mockbase64data');
      assert.strictEqual(mockCanvas.width, 1920);
      assert.strictEqual(mockCanvas.height, 1080);
      assert.strictEqual(mockVideo.currentTime, 2);
    });

    it('bounds currentTime to video duration', async () => {
      const { mockVideo } = createMockEnvironment();

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });
      // Requesting 20s, but duration is 10s
      await generateVideoThumbnail(file, 20);

      assert.strictEqual(mockVideo.currentTime, 10);
    });

    it('rejects if canvas context cannot be created', async () => {
      createMockEnvironment({ canvasContext: null });

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });
      await assert.rejects(
        () => generateVideoThumbnail(file, 1),
        (err: Error) => {
          assert.strictEqual(err.message, 'Could not get canvas context');
          return true;
        }
      );
    });

    it('rejects if video fails to load', async () => {
      createMockEnvironment({ videoError: true });

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });
      await assert.rejects(
        () => generateVideoThumbnail(file, 1),
        (err: Error) => {
          assert.strictEqual(err.message, 'Failed to load video');
          return true;
        }
      );
    });
  });

  describe('dataURLToBlob', () => {
    it('converts basic data URL to Blob', () => {
      // Base64 for "test"
      const dataURL = 'data:text/plain;base64,dGVzdA==';
      const blob = dataURLToBlob(dataURL);

      assert.strictEqual(blob.type, 'text/plain');
      assert.strictEqual(blob.size, 4);
    });

    it('handles data URL without explicit mime type, defaulting to image/jpeg', () => {
      // Intentionally mangled header to test fallback or missing match
      const dataURL = 'data:;base64,dGVzdA==';
      const blob = dataURLToBlob(dataURL);

      assert.strictEqual(blob.type, 'image/jpeg');
    });
  });
});
