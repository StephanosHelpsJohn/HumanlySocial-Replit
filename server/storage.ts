import {
  users,
  organizations,
  userOrganizations,
  creators,
  chats,
  chatMembers,
  messages,
  mediaAssets,
  instagramAccounts,
  posts,
  analyticsMetrics,
  aiReports,
  type User,
  type UpsertUser,
  type Organization,
  type InsertOrganization,
  type UserOrganization,
  type InsertUserOrganization,
  type Creator,
  type InsertCreator,
  type Chat,
  type InsertChat,
  type ChatMember,
  type InsertChatMember,
  type Message,
  type InsertMessage,
  type MediaAsset,
  type InsertMediaAsset,
  type InstagramAccount,
  type InsertInstagramAccount,
  type Post,
  type InsertPost,
  type AnalyticsMetric,
  type InsertAnalyticsMetric,
  type AIReport,
  type InsertAIReport,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, like, inArray, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Organization operations
  getOrganization(id: string): Promise<Organization | undefined>;
  getOrganizationBySlug(slug: string): Promise<Organization | undefined>;
  getOrganizations(ids: string[]): Promise<Organization[]>;
  getAllOrganizations(): Promise<Organization[]>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(
    id: string,
    org: Partial<InsertOrganization>,
  ): Promise<Organization>;

  // User organization operations
  getUserOrganizations(userId: string): Promise<UserOrganization[]>;
  getUserOrganization(
    userId: string,
    orgId: string,
  ): Promise<UserOrganization | undefined>;
  createUserOrganization(
    userOrg: InsertUserOrganization,
  ): Promise<UserOrganization>;
  updateUserRole(
    userId: string,
    orgId: string,
    role: string,
  ): Promise<UserOrganization>;

  // Creator operations
  getCreator(id: string): Promise<Creator | undefined>;
  getCreatorsByOrganization(orgId: string): Promise<Creator[]>;
  searchCreators(
    orgId: string,
    filters?: {
      location?: string;
      skills?: string[];
      minRate?: number;
      maxRate?: number;
    },
  ): Promise<Creator[]>;
  createCreator(creator: InsertCreator): Promise<Creator>;
  updateCreator(id: string, creator: Partial<InsertCreator>): Promise<Creator>;

  // Chat operations
  getChat(id: string): Promise<Chat | undefined>;
  getChatsByOrganization(orgId: string): Promise<Chat[]>;
  getUserChats(userId: string, orgId: string): Promise<Chat[]>;
  createChat(chat: InsertChat): Promise<Chat>;

  // Chat member operations
  getChatMembers(chatId: string): Promise<ChatMember[]>;
  addChatMember(member: InsertChatMember): Promise<ChatMember>;
  removeChatMember(
    chatId: string,
    userId?: string,
    creatorId?: string,
  ): Promise<void>;

  // Message operations
  getMessages(
    chatId: string,
    limit?: number,
    offset?: number,
  ): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(messageId: string, userId: string): Promise<void>;

  // Media operations
  getMediaAsset(id: string): Promise<MediaAsset | undefined>;
  getMediaAssetsByOrganization(orgId: string): Promise<MediaAsset[]>;
  createMediaAsset(asset: InsertMediaAsset): Promise<MediaAsset>;
  updateMediaAsset(
    id: string,
    asset: Partial<InsertMediaAsset>,
  ): Promise<MediaAsset>;
  deleteMediaAsset(id: string): Promise<void>;

  // Instagram operations
  getInstagramAccount(id: string): Promise<InstagramAccount | undefined>;
  getInstagramAccountsByOrganization(
    orgId: string,
  ): Promise<InstagramAccount[]>;
  createInstagramAccount(
    account: InsertInstagramAccount,
  ): Promise<InstagramAccount>;
  updateInstagramAccount(
    id: string,
    account: Partial<InsertInstagramAccount>,
  ): Promise<InstagramAccount>;

  // Post operations
  getPost(id: string): Promise<Post | undefined>;
  getPostsByOrganization(orgId: string): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, post: Partial<InsertPost>): Promise<Post>;

  // Analytics operations
  getAnalyticsMetrics(
    orgId: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<AnalyticsMetric[]>;
  createAnalyticsMetric(
    metric: InsertAnalyticsMetric,
  ): Promise<AnalyticsMetric>;
  getLatestMetrics(orgId: string): Promise<AnalyticsMetric | undefined>;

  // AI Report operations
  getAIReports(orgId: string): Promise<AIReport[]>;
  getAIReport(id: string): Promise<AIReport | undefined>;
  createAIReport(report: InsertAIReport): Promise<AIReport>;
  updateAIReport(
    id: string,
    report: Partial<InsertAIReport>,
  ): Promise<AIReport>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Organization operations
  async getOrganization(id: string): Promise<Organization | undefined> {
    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, id));
    return org;
  }

  async getOrganizationBySlug(slug: string): Promise<Organization | undefined> {
    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, slug));
    return org;
  }

  async getOrganizations(ids: string[]): Promise<Organization[]> {
    if (!ids || ids.length === 0) return [];
    return await db
      .select()
      .from(organizations)
      .where(inArray(organizations.id, ids));
  }

  async getAllOrganizations(): Promise<Organization[]> {
    return await db
      .select()
      .from(organizations)
      .orderBy(desc(organizations.createdAt));
  }

  async createOrganization(org: InsertOrganization): Promise<Organization> {
    const [created] = await db.insert(organizations).values(org).returning();
    return created;
  }

  async updateOrganization(
    id: string,
    org: Partial<InsertOrganization>,
  ): Promise<Organization> {
    const [updated] = await db
      .update(organizations)
      .set({ ...org, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning();
    return updated;
  }

  // User organization operations
  async getUserOrganizations(userId: string): Promise<UserOrganization[]> {
    return await db
      .select()
      .from(userOrganizations)
      .where(eq(userOrganizations.userId, userId));
  }

  async getUserOrganization(
    userId: string,
    orgId: string,
  ): Promise<UserOrganization | undefined> {
    const [userOrg] = await db
      .select()
      .from(userOrganizations)
      .where(
        and(
          eq(userOrganizations.userId, userId),
          eq(userOrganizations.organizationId, orgId),
        ),
      );
    return userOrg;
  }

  async createUserOrganization(
    userOrg: InsertUserOrganization,
  ): Promise<UserOrganization> {
    const [created] = await db
      .insert(userOrganizations)
      .values(userOrg)
      .returning();
    return created;
  }

  async updateUserRole(
    userId: string,
    orgId: string,
    role: string,
  ): Promise<UserOrganization> {
    const [updated] = await db
      .update(userOrganizations)
      .set({ role: role as any })
      .where(
        and(
          eq(userOrganizations.userId, userId),
          eq(userOrganizations.organizationId, orgId),
        ),
      )
      .returning();
    return updated;
  }

  // Creator operations
  async getCreator(id: string): Promise<Creator | undefined> {
    const [creator] = await db
      .select()
      .from(creators)
      .where(eq(creators.id, id));
    return creator;
  }

  async getCreatorsByOrganization(orgId: string): Promise<Creator[]> {
    return await db
      .select()
      .from(creators)
      .where(eq(creators.organizationId, orgId))
      .orderBy(desc(creators.createdAt));
  }

  async searchCreators(
    orgId: string,
    filters?: {
      location?: string;
      skills?: string[];
      minRate?: number;
      maxRate?: number;
    },
  ): Promise<Creator[]> {
    const whereConditions = [eq(creators.organizationId, orgId)];

    if (filters?.location) {
      whereConditions.push(like(creators.location, `%${filters.location}%`));
    }

    return await db
      .select()
      .from(creators)
      .where(and(...whereConditions))
      .orderBy(desc(creators.createdAt));
  }

  async createCreator(creator: InsertCreator): Promise<Creator> {
    const [created] = await db.insert(creators).values(creator).returning();
    return created;
  }

  async updateCreator(
    id: string,
    creator: Partial<InsertCreator>,
  ): Promise<Creator> {
    const [updated] = await db
      .update(creators)
      .set({ ...creator, updatedAt: new Date() })
      .where(eq(creators.id, id))
      .returning();
    return updated;
  }

  // Chat operations
  async getChat(id: string): Promise<Chat | undefined> {
    const [chat] = await db.select().from(chats).where(eq(chats.id, id));
    return chat;
  }

  async getChatsByOrganization(orgId: string): Promise<Chat[]> {
    return await db
      .select()
      .from(chats)
      .where(eq(chats.organizationId, orgId))
      .orderBy(desc(chats.updatedAt));
  }

  async getUserChats(userId: string, orgId: string): Promise<Chat[]> {
    return await db
      .select({
        id: chats.id,
        organizationId: chats.organizationId,
        type: chats.type,
        name: chats.name,
        createdBy: chats.createdBy,
        createdAt: chats.createdAt,
        updatedAt: chats.updatedAt,
      })
      .from(chats)
      .innerJoin(chatMembers, eq(chats.id, chatMembers.chatId))
      .where(
        and(eq(chats.organizationId, orgId), eq(chatMembers.userId, userId)),
      )
      .orderBy(desc(chats.updatedAt));
  }

  async createChat(chat: InsertChat): Promise<Chat> {
    const [created] = await db.insert(chats).values(chat).returning();
    return created;
  }

  // Chat member operations
  async getChatMembers(chatId: string): Promise<ChatMember[]> {
    return await db
      .select()
      .from(chatMembers)
      .where(eq(chatMembers.chatId, chatId));
  }

  async addChatMember(member: InsertChatMember): Promise<ChatMember> {
    const [created] = await db.insert(chatMembers).values(member).returning();
    return created;
  }

  async removeChatMember(
    chatId: string,
    userId?: string,
    creatorId?: string,
  ): Promise<void> {
    const whereConditions = [eq(chatMembers.chatId, chatId)];

    if (userId) {
      whereConditions.push(eq(chatMembers.userId, userId));
    }

    if (creatorId) {
      whereConditions.push(eq(chatMembers.creatorId, creatorId));
    }

    await db.delete(chatMembers).where(and(...whereConditions));
  }

  // Message operations
  async getMessages(
    chatId: string,
    limit = 50,
    offset = 0,
  ): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(desc(messages.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [created] = await db.insert(messages).values(message).returning();
    return created;
  }

  async markMessageAsRead(messageId: string, userId: string): Promise<void> {
    await db
      .update(messages)
      .set({
        readBy: sql`COALESCE(${messages.readBy}, '[]'::jsonb) || ${JSON.stringify([userId])}::jsonb`,
      })
      .where(eq(messages.id, messageId));
  }

  // Media operations
  async getMediaAsset(id: string): Promise<MediaAsset | undefined> {
    const [asset] = await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.id, id));
    return asset;
  }

  async getMediaAssetsByOrganization(orgId: string): Promise<MediaAsset[]> {
    return await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.organizationId, orgId))
      .orderBy(desc(mediaAssets.createdAt));
  }

  async createMediaAsset(asset: InsertMediaAsset): Promise<MediaAsset> {
    const [created] = await db.insert(mediaAssets).values(asset).returning();
    return created;
  }

  async updateMediaAsset(
    id: string,
    asset: Partial<InsertMediaAsset>,
  ): Promise<MediaAsset> {
    const [updated] = await db
      .update(mediaAssets)
      .set(asset)
      .where(eq(mediaAssets.id, id))
      .returning();
    return updated;
  }

  async deleteMediaAsset(id: string): Promise<void> {
    await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
  }

  // Instagram operations
  async getInstagramAccount(id: string): Promise<InstagramAccount | undefined> {
    const [account] = await db
      .select()
      .from(instagramAccounts)
      .where(eq(instagramAccounts.id, id));
    return account;
  }

  async getInstagramAccountsByOrganization(
    orgId: string,
  ): Promise<InstagramAccount[]> {
    return await db
      .select()
      .from(instagramAccounts)
      .where(eq(instagramAccounts.organizationId, orgId))
      .orderBy(desc(instagramAccounts.createdAt));
  }

  async createInstagramAccount(
    account: InsertInstagramAccount,
  ): Promise<InstagramAccount> {
    const [created] = await db
      .insert(instagramAccounts)
      .values(account)
      .returning();
    return created;
  }

  async updateInstagramAccount(
    id: string,
    account: Partial<InsertInstagramAccount>,
  ): Promise<InstagramAccount> {
    const [updated] = await db
      .update(instagramAccounts)
      .set({ ...account, updatedAt: new Date() })
      .where(eq(instagramAccounts.id, id))
      .returning();
    return updated;
  }

  // Post operations
  async getPost(id: string): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    return post;
  }

  async getPostsByOrganization(orgId: string): Promise<Post[]> {
    return await db
      .select()
      .from(posts)
      .where(eq(posts.organizationId, orgId))
      .orderBy(desc(posts.createdAt));
  }

  async createPost(post: InsertPost): Promise<Post> {
    const [created] = await db.insert(posts).values(post).returning();
    return created;
  }

  async updatePost(id: string, post: Partial<InsertPost>): Promise<Post> {
    const [updated] = await db
      .update(posts)
      .set({ ...post, updatedAt: new Date() })
      .where(eq(posts.id, id))
      .returning();
    return updated;
  }

  async deletePost(id: string): Promise<void> {
    await db.delete(posts).where(eq(posts.id, id));
  }

  // Analytics operations
  async getAnalyticsMetrics(
    orgId: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<AnalyticsMetric[]> {
    let conditions = [eq(analyticsMetrics.organizationId, orgId)];

    if (startDate) {
      conditions.push(sql`${analyticsMetrics.date} >= ${startDate}`);
    }

    if (endDate) {
      conditions.push(sql`${analyticsMetrics.date} <= ${endDate}`);
    }

    return await db
      .select()
      .from(analyticsMetrics)
      .where(and(...conditions))
      .orderBy(desc(analyticsMetrics.date));
  }

  async createAnalyticsMetric(
    metric: InsertAnalyticsMetric,
  ): Promise<AnalyticsMetric> {
    const [created] = await db
      .insert(analyticsMetrics)
      .values(metric)
      .returning();
    return created;
  }

  async getLatestMetrics(orgId: string): Promise<AnalyticsMetric | undefined> {
    const [latest] = await db
      .select()
      .from(analyticsMetrics)
      .where(eq(analyticsMetrics.organizationId, orgId))
      .orderBy(desc(analyticsMetrics.date))
      .limit(1);
    return latest;
  }

  // AI Report operations
  async getAIReports(orgId: string): Promise<AIReport[]> {
    return await db
      .select()
      .from(aiReports)
      .where(eq(aiReports.organizationId, orgId))
      .orderBy(desc(aiReports.createdAt));
  }

  async getAIReport(id: string): Promise<AIReport | undefined> {
    const [report] = await db
      .select()
      .from(aiReports)
      .where(eq(aiReports.id, id));
    return report;
  }

  async createAIReport(report: InsertAIReport): Promise<AIReport> {
    const [created] = await db.insert(aiReports).values(report).returning();
    return created;
  }

  async updateAIReport(
    id: string,
    report: Partial<InsertAIReport>,
  ): Promise<AIReport> {
    const [updated] = await db
      .update(aiReports)
      .set(report)
      .where(eq(aiReports.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
