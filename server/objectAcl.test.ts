import test from 'node:test';
import assert from 'node:assert';
import {
  setObjectAclPolicy,
  getObjectAclPolicy,
  canAccessObject,
  ObjectPermission,
  ObjectAclPolicy,
} from './objectAcl.ts';

// Mock File class from @google-cloud/storage
class MockFile {
  name: string;
  _exists: boolean = true;
  _metadata: any = {};

  constructor(name: string) {
    this.name = name;
  }

  async exists(): Promise<[boolean]> {
    return [this._exists];
  }

  async setMetadata(options: { metadata: any }): Promise<void> {
    this._metadata = options.metadata;
  }

  async getMetadata(): Promise<[any]> {
    return [{ metadata: this._metadata }];
  }
}

test('getObjectAclPolicy returns null when no metadata', async () => {
  const file = new MockFile('test.txt');
  const policy = await getObjectAclPolicy(file as any);
  assert.strictEqual(policy, null);
});

test('setObjectAclPolicy throws when file does not exist', async () => {
  const file = new MockFile('test.txt');
  file._exists = false;

  const policy: ObjectAclPolicy = { owner: 'user1', visibility: 'private' };

  await assert.rejects(
    () => setObjectAclPolicy(file as any, policy),
    /Object not found: test.txt/
  );
});

test('setObjectAclPolicy and getObjectAclPolicy work together', async () => {
  const file = new MockFile('test.txt');
  const policy: ObjectAclPolicy = { owner: 'user1', visibility: 'private' };

  await setObjectAclPolicy(file as any, policy);

  const retrievedPolicy = await getObjectAclPolicy(file as any);
  assert.deepStrictEqual(retrievedPolicy, policy);
});

test('canAccessObject returns false if no policy', async () => {
  const file = new MockFile('test.txt');
  const result = await canAccessObject({
    userId: 'user1',
    objectFile: file as any,
    requestedPermission: ObjectPermission.READ
  });
  assert.strictEqual(result, false);
});

test('canAccessObject returns true for public read without user', async () => {
  const file = new MockFile('test.txt');
  await setObjectAclPolicy(file as any, { owner: 'user1', visibility: 'public' });

  const result = await canAccessObject({
    objectFile: file as any,
    requestedPermission: ObjectPermission.READ
  });
  assert.strictEqual(result, true);
});

test('canAccessObject returns false for public write without user', async () => {
  const file = new MockFile('test.txt');
  await setObjectAclPolicy(file as any, { owner: 'user1', visibility: 'public' });

  const result = await canAccessObject({
    objectFile: file as any,
    requestedPermission: ObjectPermission.WRITE
  });
  assert.strictEqual(result, false);
});

test('canAccessObject returns true for owner regardless of visibility', async () => {
  const file = new MockFile('test.txt');
  await setObjectAclPolicy(file as any, { owner: 'user1', visibility: 'private' });

  const resultRead = await canAccessObject({
    userId: 'user1',
    objectFile: file as any,
    requestedPermission: ObjectPermission.READ
  });
  assert.strictEqual(resultRead, true);

  const resultWrite = await canAccessObject({
    userId: 'user1',
    objectFile: file as any,
    requestedPermission: ObjectPermission.WRITE
  });
  assert.strictEqual(resultWrite, true);
});

test('canAccessObject returns false for non-owner on private object', async () => {
  const file = new MockFile('test.txt');
  await setObjectAclPolicy(file as any, { owner: 'user1', visibility: 'private' });

  const resultRead = await canAccessObject({
    userId: 'user2',
    objectFile: file as any,
    requestedPermission: ObjectPermission.READ
  });
  assert.strictEqual(resultRead, false);
});

test('canAccessObject throws Error on unknown access group type', async () => {
  const file = new MockFile('test.txt');
  const policy: ObjectAclPolicy = {
    owner: 'user1',
    visibility: 'private',
    aclRules: [
      {
        group: {
          type: 'UNKNOWN_TYPE' as any,
          id: '123'
        },
        permission: ObjectPermission.READ
      }
    ]
  };
  await setObjectAclPolicy(file as any, policy);

  await assert.rejects(
    () => canAccessObject({
      userId: 'user2',
      objectFile: file as any,
      requestedPermission: ObjectPermission.READ
    }),
    /Unknown access group type: UNKNOWN_TYPE/
  );
});
