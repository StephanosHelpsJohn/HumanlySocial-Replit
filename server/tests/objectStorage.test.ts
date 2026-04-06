import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert';
import { ObjectStorageService, ObjectNotFoundError, objectStorageClient } from '../objectStorage.ts';
import { File } from '@google-cloud/storage';
import { Response } from 'express';

describe('ObjectStorageService', () => {
  let service: ObjectStorageService;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    service = new ObjectStorageService();
    originalEnv = process.env;
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    mock.restoreAll();
  });

  describe('getPublicObjectSearchPaths', () => {
    it('should parse comma-separated paths', () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = 'path1, path2 ,path3';
      const paths = service.getPublicObjectSearchPaths();
      assert.deepStrictEqual(paths, ['path1', 'path2', 'path3']);
    });

    it('should deduplicate paths', () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = 'path1, path2, path1';
      const paths = service.getPublicObjectSearchPaths();
      assert.deepStrictEqual(paths, ['path1', 'path2']);
    });

    it('should throw if env var is not set', () => {
      delete process.env.PUBLIC_OBJECT_SEARCH_PATHS;
      assert.throws(() => service.getPublicObjectSearchPaths(), /PUBLIC_OBJECT_SEARCH_PATHS not set/);
    });

    it('should throw if env var is empty', () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = '   ,  ';
      assert.throws(() => service.getPublicObjectSearchPaths(), /PUBLIC_OBJECT_SEARCH_PATHS not set/);
    });
  });

  describe('getPrivateObjectDir', () => {
    it('should return private object dir', () => {
      process.env.PRIVATE_OBJECT_DIR = 'private/dir';
      const dir = service.getPrivateObjectDir();
      assert.strictEqual(dir, 'private/dir');
    });

    it('should throw if env var is not set', () => {
      delete process.env.PRIVATE_OBJECT_DIR;
      assert.throws(() => service.getPrivateObjectDir(), /PRIVATE_OBJECT_DIR not set/);
    });
  });

  describe('normalizeObjectEntityPath', () => {
    beforeEach(() => {
      process.env.PRIVATE_OBJECT_DIR = '/mybucket/private';
    });

    it('should return raw path if not from googleapis', () => {
      const path = service.normalizeObjectEntityPath('https://example.com/file.png');
      assert.strictEqual(path, 'https://example.com/file.png');
    });

    it('should return raw path if not starting with private object dir', () => {
      const path = service.normalizeObjectEntityPath('https://storage.googleapis.com/otherbucket/file.png');
      assert.strictEqual(path, '/otherbucket/file.png');
    });

    it('should extract entity ID for valid googleapis URLs', () => {
      const path = service.normalizeObjectEntityPath('https://storage.googleapis.com/mybucket/private/123-abc');
      assert.strictEqual(path, '/objects/123-abc');
    });
  });

  describe('searchPublicObject', () => {
    it('should return null if not found', async () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = '/bucket/path';

      const fileMock = {
        exists: mock.fn(async () => [false])
      };
      const bucketMock = {
        file: mock.fn(() => fileMock)
      };
      mock.method(objectStorageClient, 'bucket', () => bucketMock);

      const result = await service.searchPublicObject('test.png');
      assert.strictEqual(result, null);

      assert.strictEqual((objectStorageClient.bucket as any).mock.calls.length, 1);
      assert.strictEqual((objectStorageClient.bucket as any).mock.calls[0].arguments[0], 'bucket');

      assert.strictEqual(bucketMock.file.mock.calls.length, 1);
      assert.strictEqual(bucketMock.file.mock.calls[0].arguments[0], 'path/test.png');
    });

    it('should return file if found', async () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = '/bucket/path';

      const fileMock = {
        exists: mock.fn(async () => [true])
      };
      const bucketMock = {
        file: mock.fn(() => fileMock)
      };
      mock.method(objectStorageClient, 'bucket', () => bucketMock);

      const result = await service.searchPublicObject('test.png');
      assert.strictEqual(result, fileMock as unknown as File);
    });
  });

  describe('getObjectEntityFile', () => {
    beforeEach(() => {
      process.env.PRIVATE_OBJECT_DIR = '/mybucket/private';
    });

    it('should throw ObjectNotFoundError for invalid prefix', async () => {
      await assert.rejects(() => service.getObjectEntityFile('/invalid/123'), ObjectNotFoundError);
    });

    it('should throw ObjectNotFoundError for missing entity ID', async () => {
      let threw = false;
      try {
        await service.getObjectEntityFile('/objects/');
      } catch (e: any) {
        threw = true;
      }
      assert.strictEqual(threw, true);
    });

    it('should throw ObjectNotFoundError if file does not exist', async () => {
      const fileMock = {
        exists: mock.fn(async () => [false])
      };
      const bucketMock = {
        file: mock.fn(() => fileMock)
      };
      mock.method(objectStorageClient, 'bucket', () => bucketMock);

      await assert.rejects(() => service.getObjectEntityFile('/objects/123-abc'), ObjectNotFoundError);

      assert.strictEqual((objectStorageClient.bucket as any).mock.calls.length, 1);
      assert.strictEqual((objectStorageClient.bucket as any).mock.calls[0].arguments[0], 'mybucket');

      assert.strictEqual(bucketMock.file.mock.calls.length, 1);
      assert.strictEqual(bucketMock.file.mock.calls[0].arguments[0], 'private/123-abc');
    });

    it('should return file if it exists', async () => {
      const fileMock = {
        exists: mock.fn(async () => [true])
      };
      const bucketMock = {
        file: mock.fn(() => fileMock)
      };
      mock.method(objectStorageClient, 'bucket', () => bucketMock);

      const result = await service.getObjectEntityFile('/objects/123-abc');
      assert.strictEqual(result, fileMock as unknown as File);
    });
  });

  describe('getObjectEntityUploadURL', () => {
    it('should throw if PRIVATE_OBJECT_DIR is not set', async () => {
      delete process.env.PRIVATE_OBJECT_DIR;
      await assert.rejects(() => service.getObjectEntityUploadURL(), /PRIVATE_OBJECT_DIR not set/);
    });

    it('should return signed URL successfully', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/mybucket/private';

      mock.method(global, 'fetch', async () => ({
        ok: true,
        json: async () => ({ signed_url: 'https://example.com/signed-url' })
      }));

      const url = await service.getObjectEntityUploadURL();
      assert.strictEqual(url, 'https://example.com/signed-url');

      const fetchCalls = (global.fetch as any).mock.calls;
      assert.strictEqual(fetchCalls.length, 1);

      const reqBody = JSON.parse(fetchCalls[0].arguments[1].body);
      assert.strictEqual(reqBody.bucket_name, 'mybucket');
      assert.ok(reqBody.object_name.startsWith('private/uploads/'));
      assert.strictEqual(reqBody.method, 'PUT');
    });

    it('should throw if fetch fails', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/mybucket/private';

      mock.method(global, 'fetch', async () => ({
        ok: false,
        status: 403
      }));

      await assert.rejects(() => service.getObjectEntityUploadURL(), /Failed to sign object URL, errorcode: 403/);
    });
  });

  describe('downloadObject', () => {
    it('should stream file with correct headers and handle public acl', async () => {
      const fileMock = {
        getMetadata: mock.fn(async () => [{
          contentType: 'image/jpeg',
          size: '12345',
          metadata: {
            'custom:aclPolicy': JSON.stringify({ visibility: 'public' })
          }
        }]),
        createReadStream: mock.fn(() => {
          return {
            on: mock.fn(),
            pipe: mock.fn()
          };
        })
      };

      const resMock = {
        set: mock.fn(),
        status: mock.fn(() => resMock),
        json: mock.fn(),
        headersSent: false
      };

      await service.downloadObject(fileMock as unknown as File, resMock as unknown as Response, 7200);

      assert.strictEqual(fileMock.getMetadata.mock.calls.length, 2);

      assert.strictEqual(resMock.set.mock.calls.length, 1);
      assert.deepStrictEqual(resMock.set.mock.calls[0].arguments[0], {
        'Content-Type': 'image/jpeg',
        'Content-Length': '12345',
        'Cache-Control': 'public, max-age=7200'
      });

      assert.strictEqual(fileMock.createReadStream.mock.calls.length, 1);
    });

    it('should stream file with correct headers and handle private acl', async () => {
      const fileMock = {
        getMetadata: mock.fn(async () => [{ contentType: undefined, size: '67890' }]),
        createReadStream: mock.fn(() => {
          return {
            on: mock.fn(),
            pipe: mock.fn()
          };
        })
      };

      const resMock = {
        set: mock.fn(),
        status: mock.fn(() => resMock),
        json: mock.fn(),
        headersSent: false
      };

      await service.downloadObject(fileMock as unknown as File, resMock as unknown as Response, 3600);

      assert.strictEqual(resMock.set.mock.calls.length, 1);
      assert.deepStrictEqual(resMock.set.mock.calls[0].arguments[0], {
        'Content-Type': 'application/octet-stream',
        'Content-Length': '67890',
        'Cache-Control': 'private, max-age=3600'
      });
    });

    it('should handle errors during download gracefully', async () => {
      const fileMock = {
        getMetadata: mock.fn(async () => {
          throw new Error('Network error');
        })
      };

      const resMock = {
        set: mock.fn(),
        status: mock.fn(() => resMock),
        json: mock.fn(),
        headersSent: false
      };

      const originalConsoleError = console.error;
      console.error = mock.fn();

      await service.downloadObject(fileMock as unknown as File, resMock as unknown as Response);

      console.error = originalConsoleError;

      assert.strictEqual(resMock.status.mock.calls.length, 1);
      assert.strictEqual(resMock.status.mock.calls[0].arguments[0], 500);
      assert.strictEqual(resMock.json.mock.calls.length, 1);
      assert.deepStrictEqual(resMock.json.mock.calls[0].arguments[0], { error: 'Error downloading file' });
    });
  });
});
