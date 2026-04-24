import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert';
import { DatabaseStorage } from './storage';
import { db } from './db';
import type { User, UpsertUser } from '@shared/schema';

describe('DatabaseStorage - User Operations', () => {
  let storage: DatabaseStorage;

  beforeEach(() => {
    mock.restoreAll();
    storage = new DatabaseStorage();
  });

  it('getUser should return a user when found', async () => {
    const mockUser: User = {
      id: 'test-user-id',
      email: 'test@example.com',
      displayName: 'Test User',
      profilePictureUrl: null,
      role: 'user',
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    };

    // Mock the chain db.select().from().where()
    mock.method(db, 'select', (() => ({
      from: () => ({
        where: () => Promise.resolve([mockUser]),
      }),
    })) as any);

    const user = await storage.getUser('test-user-id');
    assert.deepStrictEqual(user, mockUser);
  });

  it('getUser should return undefined when user not found', async () => {
    // Mock the chain to return an empty array
    mock.method(db, 'select', (() => ({
      from: () => ({
        where: () => Promise.resolve([]),
      }),
    })) as any);

    const user = await storage.getUser('non-existent-id');
    assert.strictEqual(user, undefined);
  });

  it('getAllUsers should return an array of users', async () => {
    const mockUsers: User[] = [
      {
        id: 'user-1',
        email: 'user1@example.com',
        displayName: 'User 1',
        profilePictureUrl: null,
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLoginAt: null,
      },
      {
        id: 'user-2',
        email: 'user2@example.com',
        displayName: 'User 2',
        profilePictureUrl: null,
        role: 'admin',
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLoginAt: null,
      },
    ];

    // Mock the chain db.select().from().orderBy()
    mock.method(db, 'select', (() => ({
      from: () => ({
        orderBy: () => Promise.resolve(mockUsers),
      }),
    })) as any);

    const users = await storage.getAllUsers();
    assert.deepStrictEqual(users, mockUsers);
  });

  it('upsertUser should insert or update a user and return the user', async () => {
    const mockUser: User = {
      id: 'upsert-user-id',
      email: 'upsert@example.com',
      displayName: 'Upserted User',
      profilePictureUrl: null,
      role: 'user',
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    };

    const userData: UpsertUser = {
      id: 'upsert-user-id',
      email: 'upsert@example.com',
      displayName: 'Upserted User',
    };

    // Mock the chain db.insert().values().onConflictDoUpdate().returning()
    mock.method(db, 'insert', (() => ({
      values: () => ({
        onConflictDoUpdate: () => ({
          returning: () => Promise.resolve([mockUser]),
        }),
      }),
    })) as any);

    const user = await storage.upsertUser(userData);
    assert.deepStrictEqual(user, mockUser);
  });
});
