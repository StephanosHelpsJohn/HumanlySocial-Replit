import { test, describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert';
import { Response } from 'express';
import { ObjectStorageService, ObjectNotFoundError, objectStorageClient } from './objectStorage.ts';

describe('ObjectStorageService', () => {
  let service: ObjectStorageService;

  beforeEach(() => {
    service = new ObjectStorageService();
  });

  afterEach(() => {
    mock.restoreAll();
    delete process.env.PUBLIC_OBJECT_SEARCH_PATHS;
    delete process.env.PRIVATE_OBJECT_DIR;
  });

  describe('Environment Variables Handling', () => {
    it('getPublicObjectSearchPaths throws error when not set', () => {
      delete process.env.PUBLIC_OBJECT_SEARCH_PATHS;
      assert.throws(() => {
        service.getPublicObjectSearchPaths();
      }, /PUBLIC_OBJECT_SEARCH_PATHS not set/);
    });

    it('getPublicObjectSearchPaths returns array of paths', () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = ' /bucket1 , /bucket2,  ';
      const paths = service.getPublicObjectSearchPaths();
      assert.deepStrictEqual(paths, ['/bucket1', '/bucket2']);
    });

    it('getPrivateObjectDir throws error when not set', () => {
      delete process.env.PRIVATE_OBJECT_DIR;
      assert.throws(() => {
        service.getPrivateObjectDir();
      }, /PRIVATE_OBJECT_DIR not set/);
    });

    it('getPrivateObjectDir returns directory', () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      const dir = service.getPrivateObjectDir();
      assert.strictEqual(dir, '/private-dir');
    });
  });

  describe('downloadObject', () => {
    it('sets correct headers and pipes stream for a public object', async () => {
      const streamMock = { on: mock.fn(), pipe: mock.fn((res) => res) };
      const mockFile = {
        getMetadata: async () => [{ contentType: 'text/plain', size: 100, metadata: { 'custom:aclPolicy': JSON.stringify({ visibility: 'public' }) } }],
        createReadStream: () => streamMock
      } as any;

      const mockRes = {
        set: mock.fn(),
        headersSent: false,
        status: mock.fn(() => mockRes),
        json: mock.fn()
      } as any;

      await service.downloadObject(mockFile, mockRes, 1800);

      assert.strictEqual(mockRes.set.mock.calls.length, 1);
      assert.deepStrictEqual(mockRes.set.mock.calls[0].arguments[0], {
        'Content-Type': 'text/plain',
        'Content-Length': 100,
        'Cache-Control': 'public, max-age=1800'
      });
      assert.strictEqual(streamMock.pipe.mock.calls.length, 1);
      assert.strictEqual(streamMock.pipe.mock.calls[0].arguments[0], mockRes);
    });

    it('sets correct headers for a private object', async () => {
      const mockFile = {
        getMetadata: async () => [{ contentType: 'image/jpeg', size: 200, metadata: { 'custom:aclPolicy': JSON.stringify({ visibility: 'private' }) } }],
        createReadStream: () => ({ on: mock.fn(), pipe: mock.fn() })
      } as any;

      const mockRes = { set: mock.fn(), status: mock.fn(() => mockRes), json: mock.fn() } as any;

      await service.downloadObject(mockFile, mockRes);

      assert.deepStrictEqual(mockRes.set.mock.calls[0].arguments[0], {
        'Content-Type': 'image/jpeg',
        'Content-Length': 200,
        'Cache-Control': 'private, max-age=3600'
      });
    });

    it('handles download error gracefully', async () => {
      const mockFile = {
        getMetadata: async () => { throw new Error('metadata error'); }
      } as any;

      const mockRes = {
        set: mock.fn(),
        headersSent: false,
        status: mock.fn(() => mockRes),
        json: mock.fn()
      } as any;

      const consoleErrorMock = mock.method(console, 'error', () => {});

      await service.downloadObject(mockFile, mockRes);

      assert.strictEqual(consoleErrorMock.mock.calls.length, 1);
      assert.strictEqual(mockRes.status.mock.calls[0].arguments[0], 500);
      assert.deepStrictEqual(mockRes.json.mock.calls[0].arguments[0], { error: 'Error downloading file' });
    });
  });

  describe('getObjectEntityUploadURL', () => {
    it('throws error if PRIVATE_OBJECT_DIR is not set', async () => {
      delete process.env.PRIVATE_OBJECT_DIR;
      await assert.rejects(
        async () => await service.getObjectEntityUploadURL(),
        /PRIVATE_OBJECT_DIR not set/
      );
    });

    it('returns signed URL on successful fetch', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      const fetchMock = mock.method(global, 'fetch', async () => ({
        ok: true,
        json: async () => ({ signed_url: 'https://storage.example.com/upload-url' })
      }));

      const url = await service.getObjectEntityUploadURL();

      assert.strictEqual(url, 'https://storage.example.com/upload-url');
      assert.strictEqual(fetchMock.mock.calls.length, 1);

      const reqInfo = fetchMock.mock.calls[0].arguments[0];
      const reqInit = fetchMock.mock.calls[0].arguments[1];

      assert.strictEqual(reqInfo, 'http://127.0.0.1:1106/object-storage/signed-object-url');
      assert.strictEqual(reqInit.method, 'POST');
      const body = JSON.parse(reqInit.body as string);
      assert.strictEqual(body.bucketName, undefined); // using mapped bucket_name
      assert.strictEqual(body.bucket_name, 'private-dir');
      assert.ok(body.object_name.startsWith('uploads/'));
      assert.strictEqual(body.method, 'PUT');
    });

    it('throws error if fetch fails', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      mock.method(global, 'fetch', async () => ({
        ok: false,
        status: 500
      }));

      await assert.rejects(
        async () => await service.getObjectEntityUploadURL(),
        /Failed to sign object URL, errorcode: 500/
      );
    });
  });

  describe('getObjectEntityFile', () => {
    it('throws ObjectNotFoundError if path does not start with /objects/', async () => {
      await assert.rejects(
        async () => await service.getObjectEntityFile('/invalid/path'),
        ObjectNotFoundError
      );
    });

    it('throws ObjectNotFoundError if path has no entity id', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      mock.method(objectStorageClient, 'bucket', () => ({
        file: () => ({ exists: async () => [false] })
      }));
      await assert.rejects(
        async () => await service.getObjectEntityFile('/objects/'),
        ObjectNotFoundError
      );
    });

    it('throws ObjectNotFoundError if object file does not exist', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      mock.method(objectStorageClient, 'bucket', () => ({
        file: () => ({ exists: async () => [false] })
      }));

      await assert.rejects(
        async () => await service.getObjectEntityFile('/objects/123'),
        ObjectNotFoundError
      );
    });

    it('returns file if object exists', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      const mockFileObj = { exists: async () => [true] };
      let bucketNameArg = '';
      let fileNameArg = '';

      mock.method(objectStorageClient, 'bucket', (bucketName: string) => {
        bucketNameArg = bucketName;
        return {
          file: (fileName: string) => {
            fileNameArg = fileName;
            return mockFileObj;
          }
        };
      });

      const result = await service.getObjectEntityFile('/objects/123/test.jpg');

      assert.strictEqual(result, mockFileObj);
      assert.strictEqual(bucketNameArg, 'private-dir');
      assert.strictEqual(fileNameArg, '123/test.jpg');
    });
  });

  describe('trySetObjectEntityAclPolicy', () => {
    it('returns normalized path if it does not start with /', async () => {
      const result = await service.trySetObjectEntityAclPolicy('invalid-path', { owner: 'user1', visibility: 'public' });
      assert.strictEqual(result, 'invalid-path');
    });

    it('sets ACL policy and returns normalized path', async () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      const mockSetMetadata = mock.fn();

      mock.method(objectStorageClient, 'bucket', () => {
        return {
          file: () => {
            return {
              exists: async () => [true],
              setMetadata: mockSetMetadata
            };
          }
        };
      });

      const aclPolicy = { owner: 'user1', visibility: 'public' as const };
      const result = await service.trySetObjectEntityAclPolicy('/objects/123', aclPolicy);

      assert.strictEqual(result, '/objects/123');
      assert.strictEqual(mockSetMetadata.mock.calls.length, 1);

      const setMetadataArg = mockSetMetadata.mock.calls[0].arguments[0];
      assert.strictEqual(
        setMetadataArg.metadata['custom:aclPolicy'],
        JSON.stringify(aclPolicy)
      );
    });
  });

  describe('canAccessObjectEntity', () => {
    it('returns true if canAccessObject evaluates to true', async () => {
      const mockFile = {
        getMetadata: async () => [{ metadata: { 'custom:aclPolicy': JSON.stringify({ visibility: 'public' }) } }]
      } as any;

      const result = await service.canAccessObjectEntity({
        objectFile: mockFile,
        requestedPermission: 'read' as any
      });

      assert.strictEqual(result, true);
    });

    it('returns false if canAccessObject evaluates to false', async () => {
      const mockFile = {
        getMetadata: async () => [{ metadata: { 'custom:aclPolicy': JSON.stringify({ visibility: 'private', owner: 'user1' }) } }]
      } as any;

      const result = await service.canAccessObjectEntity({
        userId: 'user2',
        objectFile: mockFile,
        requestedPermission: 'read' as any
      });

      assert.strictEqual(result, false);
    });
  });

  describe('normalizeObjectEntityPath', () => {
    it('returns rawPath if it does not start with https://storage.googleapis.com/', () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      const result = service.normalizeObjectEntityPath('/custom/path');
      assert.strictEqual(result, '/custom/path');
    });

    it('returns extracted path if it does not match PRIVATE_OBJECT_DIR', () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      const result = service.normalizeObjectEntityPath('https://storage.googleapis.com/other-dir/file.jpg');
      assert.strictEqual(result, '/other-dir/file.jpg');
    });

    it('normalizes path correctly based on PRIVATE_OBJECT_DIR', () => {
      process.env.PRIVATE_OBJECT_DIR = '/private-dir';
      const result = service.normalizeObjectEntityPath('https://storage.googleapis.com/private-dir/1234/test.jpg');
      assert.strictEqual(result, '/objects/1234/test.jpg');
    });
  });

  describe('searchPublicObject', () => {
    it('returns null if object does not exist in any search path', async () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = '/bucket1,/bucket2';

      mock.method(objectStorageClient, 'bucket', (bucketName: string) => {
        return {
          file: (fileName: string) => {
            return {
              exists: async () => [false]
            };
          }
        };
      });

      const result = await service.searchPublicObject('test.txt');
      assert.strictEqual(result, null);
    });

    it('returns file if object exists in a search path', async () => {
      process.env.PUBLIC_OBJECT_SEARCH_PATHS = '/bucket1,/bucket2';

      mock.method(objectStorageClient, 'bucket', (bucketName: string) => {
        return {
          file: (fileName: string) => {
            return {
              exists: async () => [bucketName === 'bucket2' && fileName === 'test.txt']
            };
          }
        };
      });

      const result = await service.searchPublicObject('test.txt');
      assert.ok(result);
    });

  });
});
