import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert';
import { canAccessObject, getObjectAclPolicy, ObjectPermission, ObjectAclPolicy, ObjectAccessGroupType } from './objectAcl.ts';
import { File } from '@google-cloud/storage';
import * as storageModule from './storage.ts';
import { mock } from 'node:test';

// Helper to create a mock File object
function createMockFile(metadata?: any): File {
  return {
    getMetadata: async () => [metadata || {}],
  } as unknown as File;
}

const ACL_POLICY_METADATA_KEY = "custom:aclPolicy";

describe('objectAcl', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  describe('getObjectAclPolicy', () => {
    test('returns null if no metadata is found', async () => {
      const file = createMockFile();
      const policy = await getObjectAclPolicy(file);
      assert.strictEqual(policy, null);
    });

    test('returns null if ACL policy metadata is missing', async () => {
      const file = createMockFile({ metadata: { someOtherKey: 'value' } });
      const policy = await getObjectAclPolicy(file);
      assert.strictEqual(policy, null);
    });

    test('parses and returns the ACL policy correctly', async () => {
      const aclPolicy: ObjectAclPolicy = {
        owner: 'user-1',
        visibility: 'private'
      };
      const file = createMockFile({
        metadata: {
          [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy)
        }
      });
      const policy = await getObjectAclPolicy(file);
      assert.deepStrictEqual(policy, aclPolicy);
    });
  });

  describe('canAccessObject', () => {
    test('returns false if no ACL policy exists', async () => {
      const file = createMockFile();
      const canAccess = await canAccessObject({
        userId: 'user-1',
        objectFile: file,
        requestedPermission: ObjectPermission.READ
      });
      assert.strictEqual(canAccess, false);
    });

    test('allows READ access for public objects without userId', async () => {
      const aclPolicy: ObjectAclPolicy = { owner: 'user-1', visibility: 'public' };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });
      const canAccess = await canAccessObject({
        objectFile: file,
        requestedPermission: ObjectPermission.READ
      });
      assert.strictEqual(canAccess, true);
    });

    test('rejects WRITE access for public objects without userId', async () => {
      const aclPolicy: ObjectAclPolicy = { owner: 'user-1', visibility: 'public' };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });
      const canAccess = await canAccessObject({
        objectFile: file,
        requestedPermission: ObjectPermission.WRITE
      });
      assert.strictEqual(canAccess, false);
    });

    test('rejects READ access for private objects without userId', async () => {
      const aclPolicy: ObjectAclPolicy = { owner: 'user-1', visibility: 'private' };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });
      const canAccess = await canAccessObject({
        objectFile: file,
        requestedPermission: ObjectPermission.READ
      });
      assert.strictEqual(canAccess, false);
    });

    test('allows access if userId matches owner', async () => {
      const aclPolicy: ObjectAclPolicy = { owner: 'user-owner', visibility: 'private' };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });

      const canAccessRead = await canAccessObject({
        userId: 'user-owner',
        objectFile: file,
        requestedPermission: ObjectPermission.READ
      });
      assert.strictEqual(canAccessRead, true);

      const canAccessWrite = await canAccessObject({
        userId: 'user-owner',
        objectFile: file,
        requestedPermission: ObjectPermission.WRITE
      });
      assert.strictEqual(canAccessWrite, true);
    });

    test('rejects access if userId does not match owner and no ACL rules match', async () => {
      const aclPolicy: ObjectAclPolicy = { owner: 'user-owner', visibility: 'private', aclRules: [] };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });

      const canAccess = await canAccessObject({
        userId: 'user-other',
        objectFile: file,
        requestedPermission: ObjectPermission.READ
      });
      assert.strictEqual(canAccess, false);
    });

    test('allows access for ORGANIZATION rule if user is a member', async () => {
      mock.method(storageModule.storage, 'getUserOrganization', async (userId: string, orgId: string) => {
        if (userId === 'user-org-member' && orgId === 'org-1') return { id: 'uo-1' };
        return undefined;
      });

      const aclPolicy: ObjectAclPolicy = {
        owner: 'user-owner',
        visibility: 'private',
        aclRules: [
          { group: { type: ObjectAccessGroupType.ORGANIZATION, id: 'org-1' }, permission: ObjectPermission.READ }
        ]
      };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });

      const canAccess = await canAccessObject({
        userId: 'user-org-member',
        objectFile: file,
        requestedPermission: ObjectPermission.READ
      });
      assert.strictEqual(canAccess, true);
    });

    test('rejects access for ORGANIZATION rule if user is not a member', async () => {
      mock.method(storageModule.storage, 'getUserOrganization', async () => undefined);

      const aclPolicy: ObjectAclPolicy = {
        owner: 'user-owner',
        visibility: 'private',
        aclRules: [
          { group: { type: ObjectAccessGroupType.ORGANIZATION, id: 'org-1' }, permission: ObjectPermission.READ }
        ]
      };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });

      const canAccess = await canAccessObject({
        userId: 'user-other',
        objectFile: file,
        requestedPermission: ObjectPermission.READ
      });
      assert.strictEqual(canAccess, false);
    });

    test('allows access for SUPERADMIN rule if user is superadmin', async () => {
      mock.method(storageModule.storage, 'getUser', async (userId: string) => {
        if (userId === 'user-superadmin') return { id: 'user-superadmin', isSuperAdmin: true };
        return { id: userId, isSuperAdmin: false };
      });

      const aclPolicy: ObjectAclPolicy = {
        owner: 'user-owner',
        visibility: 'private',
        aclRules: [
          { group: { type: ObjectAccessGroupType.SUPERADMIN, id: 'superadmin' }, permission: ObjectPermission.WRITE }
        ]
      };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });

      const canAccess = await canAccessObject({
        userId: 'user-superadmin',
        objectFile: file,
        requestedPermission: ObjectPermission.WRITE
      });
      assert.strictEqual(canAccess, true);
    });

    test('rejects access for SUPERADMIN rule if user is not superadmin', async () => {
      mock.method(storageModule.storage, 'getUser', async (userId: string) => {
        return { id: userId, isSuperAdmin: false };
      });

      const aclPolicy: ObjectAclPolicy = {
        owner: 'user-owner',
        visibility: 'private',
        aclRules: [
          { group: { type: ObjectAccessGroupType.SUPERADMIN, id: 'superadmin' }, permission: ObjectPermission.WRITE }
        ]
      };
      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });

      const canAccess = await canAccessObject({
        userId: 'user-other',
        objectFile: file,
        requestedPermission: ObjectPermission.WRITE
      });
      assert.strictEqual(canAccess, false);
    });

    test('throws error if aclRules contains an unknown ObjectAccessGroupType', async () => {
      // Create a policy with an invalid/unknown group type rule to hit the default case in createObjectAccessGroup
      const aclPolicy = {
        owner: 'user-owner',
        visibility: 'private',
        aclRules: [
          {
            group: { type: "INVALID_TYPE", id: "some-id" },
            permission: ObjectPermission.READ
          }
        ]
      };

      const file = createMockFile({
        metadata: { [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy) }
      });

      await assert.rejects(
        async () => {
          await canAccessObject({
            userId: 'user-other',
            objectFile: file,
            requestedPermission: ObjectPermission.READ
          });
        },
        (err: Error) => {
          assert.match(err.message, /Unknown access group type: INVALID_TYPE/);
          return true;
        }
      );
    });
  });
});
