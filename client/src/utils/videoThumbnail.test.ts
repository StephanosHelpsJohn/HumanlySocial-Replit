import { test, describe, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { generateVideoThumbnail, dataURLToBlob } from './videoThumbnail.ts';

describe('videoThumbnail', () => {
  let originalDocument: any;
  let originalURL: any;

  beforeEach(() => {
    originalDocument = global.document;
    originalURL = global.URL;

    // Setup mocks for global.URL
    global.URL = {
      ...global.URL,
      createObjectURL: mock.fn(() => 'blob:test-url'),
      revokeObjectURL: mock.fn(),
    } as any;
  });

  afterEach(() => {
    global.document = originalDocument;
    global.URL = originalURL;
    mock.restoreAll();
  });

  describe('generateVideoThumbnail', () => {
    test('should generate a thumbnail successfully', async () => {
      // Mock Canvas and Context
      const mockContext = {
        drawImage: mock.fn(),
      };

      const mockCanvas = {
        getContext: mock.fn(() => mockContext),
        toDataURL: mock.fn(() => 'data:image/jpeg;base64,testdata'),
        width: 0,
        height: 0,
      };

      // Mock Video
      const listeners: Record<string, Function> = {};
      const mockVideo = {
        addEventListener: mock.fn((event: string, callback: Function) => {
          listeners[event] = callback;
        }),
        videoWidth: 1920,
        videoHeight: 1080,
        duration: 10,
        currentTime: 0,
        src: '',
        load: mock.fn(() => {
          // Simulate the async events firing
          setTimeout(() => {
            if (listeners['loadedmetadata']) listeners['loadedmetadata']();
            setTimeout(() => {
              if (listeners['seeked']) listeners['seeked']();
            }, 0);
          }, 0);
        }),
      };

      // Mock Document
      global.document = {
        createElement: mock.fn((tag: string) => {
          if (tag === 'video') return mockVideo;
          if (tag === 'canvas') return mockCanvas;
          return {};
        }),
      } as any;

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });
      const result = await generateVideoThumbnail(file, 2);

      assert.strictEqual(result, 'data:image/jpeg;base64,testdata');

      // Verify canvas context calls
      assert.strictEqual(mockCanvas.width, 1920);
      assert.strictEqual(mockCanvas.height, 1080);
      assert.strictEqual(mockVideo.currentTime, 2);

      assert.strictEqual(mockContext.drawImage.mock.calls.length, 1);
      assert.deepStrictEqual(mockContext.drawImage.mock.calls[0].arguments, [
        mockVideo, 0, 0, 1920, 1080
      ]);

      assert.strictEqual(global.URL.revokeObjectURL.mock.calls.length, 1);
      assert.strictEqual(global.URL.revokeObjectURL.mock.calls[0].arguments[0], 'blob:test-url');
    });

    test('should reject if canvas context is not available', async () => {
      const mockCanvas = {
        getContext: mock.fn(() => null),
      };

      const mockVideo = {
        addEventListener: mock.fn(),
      };

      global.document = {
        createElement: mock.fn((tag: string) => {
          if (tag === 'video') return mockVideo;
          if (tag === 'canvas') return mockCanvas;
          return {};
        }),
      } as any;

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });

      await assert.rejects(
        () => generateVideoThumbnail(file),
        { message: 'Could not get canvas context' }
      );
    });

    test('should reject if video loading fails', async () => {
      const mockContext = {};
      const mockCanvas = {
        getContext: mock.fn(() => mockContext),
      };

      const listeners: Record<string, Function> = {};
      const mockVideo = {
        addEventListener: mock.fn((event: string, callback: Function) => {
          listeners[event] = callback;
        }),
        src: '',
        load: mock.fn(() => {
          setTimeout(() => {
            if (listeners['error']) listeners['error']();
          }, 0);
        }),
      };

      global.document = {
        createElement: mock.fn((tag: string) => {
          if (tag === 'video') return mockVideo;
          if (tag === 'canvas') return mockCanvas;
          return {};
        }),
      } as any;

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });

      await assert.rejects(
        () => generateVideoThumbnail(file),
        { message: 'Failed to load video' }
      );
    });

    test('should cap currentTime to video duration', async () => {
      // Mock Canvas and Context
      const mockContext = {
        drawImage: mock.fn(),
      };

      const mockCanvas = {
        getContext: mock.fn(() => mockContext),
        toDataURL: mock.fn(() => 'data:image/jpeg;base64,testdata'),
        width: 0,
        height: 0,
      };

      // Mock Video
      const listeners: Record<string, Function> = {};
      const mockVideo = {
        addEventListener: mock.fn((event: string, callback: Function) => {
          listeners[event] = callback;
        }),
        videoWidth: 1920,
        videoHeight: 1080,
        duration: 5,
        currentTime: 0,
        src: '',
        load: mock.fn(() => {
          // Simulate the async events firing
          setTimeout(() => {
            if (listeners['loadedmetadata']) listeners['loadedmetadata']();
            setTimeout(() => {
              if (listeners['seeked']) listeners['seeked']();
            }, 0);
          }, 0);
        }),
      };

      // Mock Document
      global.document = {
        createElement: mock.fn((tag: string) => {
          if (tag === 'video') return mockVideo;
          if (tag === 'canvas') return mockCanvas;
          return {};
        }),
      } as any;

      const file = new File([''], 'test.mp4', { type: 'video/mp4' });
      // Request thumbnail at 10 seconds, but duration is only 5
      await generateVideoThumbnail(file, 10);

      assert.strictEqual(mockVideo.currentTime, 5); // Capped to duration
    });
  });

  describe('dataURLToBlob', () => {
    test('should convert valid data URL to Blob', () => {
      // Small 1x1 black pixel PNG base64
      const b64Data = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
      const dataUrl = `data:image/png;base64,${b64Data}`;

      const blob = dataURLToBlob(dataUrl);

      assert.ok(blob instanceof Blob);
      assert.strictEqual(blob.type, 'image/png');
      assert.strictEqual(blob.size, 68); // Decoded length of the b64
    });

    test('should fallback to image/jpeg if mime type is missing', () => {
      const b64Data = btoa('test data');
      const dataUrl = `data:;base64,${b64Data}`;

      const blob = dataURLToBlob(dataUrl);

      assert.ok(blob instanceof Blob);
      assert.strictEqual(blob.type, 'image/jpeg');
      assert.strictEqual(blob.size, 9);
    });
  });
});
