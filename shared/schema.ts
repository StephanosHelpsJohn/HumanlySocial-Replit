import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  decimal,
  uuid,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enums
export const userRoleEnum = pgEnum('user_role', ['superadmin', 'org_admin', 'manager', 'contributor', 'viewer', 'creator']);
export const creatorStatusEnum = pgEnum('creator_status', ['pending', 'approved', 'rejected']);
export const chatTypeEnum = pgEnum('chat_type', ['direct', 'group']);
export const messageTypeEnum = pgEnum('message_type', ['text', 'image', 'file']);

// Organizations table
export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  domain: varchar("domain", { length: 255 }),
  logo: varchar("logo", { length: 500 }),
  settings: jsonb("settings").default('{}'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Users table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User organization memberships
export const userOrganizations = pgTable("user_organizations", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  role: userRoleEnum("role").notNull().default('contributor'),
  createdAt: timestamp("created_at").defaultNow(),
});

// Creators table
export const creators = pgTable("creators", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  bio: text("bio"),
  location: varchar("location", { length: 255 }),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  skills: jsonb("skills").default('[]'),
  portfolio: jsonb("portfolio").default('[]'),
  rate: decimal("rate", { precision: 10, scale: 2 }),
  rateType: varchar("rate_type", { length: 50 }).default('project'),
  rating: decimal("rating", { precision: 3, scale: 2 }).default('0'),
  reviewCount: integer("review_count").default(0),
  status: creatorStatusEnum("status").default('pending'),
  profileImage: varchar("profile_image", { length: 500 }),
  socialLinks: jsonb("social_links").default('{}'),
  availability: boolean("availability").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chats table
export const chats = pgTable("chats", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  type: chatTypeEnum("type").notNull().default('direct'),
  name: varchar("name", { length: 255 }),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat members table
export const chatMembers = pgTable("chat_members", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  chatId: uuid("chat_id").notNull().references(() => chats.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }),
  creatorId: uuid("creator_id").references(() => creators.id, { onDelete: 'cascade' }),
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Messages table
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  chatId: uuid("chat_id").notNull().references(() => chats.id, { onDelete: 'cascade' }),
  senderId: varchar("sender_id").references(() => users.id),
  senderCreatorId: uuid("sender_creator_id").references(() => creators.id),
  type: messageTypeEnum("type").notNull().default('text'),
  content: text("content").notNull(),
  attachments: jsonb("attachments").default('[]'),
  readBy: jsonb("read_by").default('[]'),
  createdAt: timestamp("created_at").defaultNow(),
});

// Media assets table
export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  uploadedBy: varchar("uploaded_by").notNull().references(() => users.id),
  filename: varchar("filename", { length: 255 }).notNull(),
  originalName: varchar("original_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  size: integer("size").notNull(),
  url: varchar("url", { length: 500 }).notNull(),
  thumbnailUrl: varchar("thumbnail_url", { length: 500 }),
  tags: jsonb("tags").default('[]'),
  metadata: jsonb("metadata").default('{}'),
  createdAt: timestamp("created_at").defaultNow(),
});

// Instagram accounts table
export const instagramAccounts = pgTable("instagram_accounts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  igUserId: varchar("ig_user_id", { length: 100 }).notNull(),
  username: varchar("username", { length: 100 }).notNull(),
  accessToken: text("access_token").notNull(),
  tokenExpiresAt: timestamp("token_expires_at"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Posts table
export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  instagramAccountId: uuid("instagram_account_id").references(() => instagramAccounts.id),
  title: varchar("title", { length: 255 }),
  caption: text("caption"),
  mediaAssets: jsonb("media_assets").default('[]'),
  coverPhoto: varchar("cover_photo", { length: 500 }),
  hashtags: jsonb("hashtags").default('[]'),
  platforms: jsonb("platforms").default('["instagram"]'),
  scheduledFor: timestamp("scheduled_for"),
  publishedAt: timestamp("published_at"),
  igPostId: varchar("ig_post_id", { length: 100 }),
  status: varchar("status", { length: 50 }).default('draft'),
  metrics: jsonb("metrics").default('{}'),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Analytics metrics table
export const analyticsMetrics = pgTable("analytics_metrics", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  instagramAccountId: uuid("instagram_account_id").references(() => instagramAccounts.id),
  date: timestamp("date").notNull(),
  followers: integer("followers").default(0),
  following: integer("following").default(0),
  posts: integer("posts").default(0),
  impressions: integer("impressions").default(0),
  reach: integer("reach").default(0),
  engagement: integer("engagement").default(0),
  engagementRate: decimal("engagement_rate", { precision: 5, scale: 4 }).default('0'),
  metadata: jsonb("metadata").default('{}'),
  createdAt: timestamp("created_at").defaultNow(),
});

// AI reports table
export const aiReports = pgTable("ai_reports", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  type: varchar("type", { length: 100 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  insights: jsonb("insights").default('[]'),
  recommendations: jsonb("recommendations").default('[]'),
  generatedBy: varchar("generated_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const organizationsRelations = relations(organizations, ({ many }) => ({
  userOrganizations: many(userOrganizations),
  creators: many(creators),
  chats: many(chats),
  mediaAssets: many(mediaAssets),
  instagramAccounts: many(instagramAccounts),
  posts: many(posts),
  analyticsMetrics: many(analyticsMetrics),
  aiReports: many(aiReports),
}));

export const usersRelations = relations(users, ({ many }) => ({
  userOrganizations: many(userOrganizations),
  createdChats: many(chats),
  chatMembers: many(chatMembers),
  sentMessages: many(messages),
  uploadedMedia: many(mediaAssets),
  createdPosts: many(posts),
  generatedReports: many(aiReports),
}));

export const userOrganizationsRelations = relations(userOrganizations, ({ one }) => ({
  user: one(users, { fields: [userOrganizations.userId], references: [users.id] }),
  organization: one(organizations, { fields: [userOrganizations.organizationId], references: [organizations.id] }),
}));

export const creatorsRelations = relations(creators, ({ one, many }) => ({
  user: one(users, { fields: [creators.userId], references: [users.id] }),
  organization: one(organizations, { fields: [creators.organizationId], references: [organizations.id] }),
  chatMembers: many(chatMembers),
  sentMessages: many(messages),
}));

export const chatsRelations = relations(chats, ({ one, many }) => ({
  organization: one(organizations, { fields: [chats.organizationId], references: [organizations.id] }),
  createdBy: one(users, { fields: [chats.createdBy], references: [users.id] }),
  members: many(chatMembers),
  messages: many(messages),
}));

export const chatMembersRelations = relations(chatMembers, ({ one }) => ({
  chat: one(chats, { fields: [chatMembers.chatId], references: [chats.id] }),
  user: one(users, { fields: [chatMembers.userId], references: [users.id] }),
  creator: one(creators, { fields: [chatMembers.creatorId], references: [creators.id] }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  chat: one(chats, { fields: [messages.chatId], references: [chats.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
  senderCreator: one(creators, { fields: [messages.senderCreatorId], references: [creators.id] }),
}));

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  organization: one(organizations, { fields: [mediaAssets.organizationId], references: [organizations.id] }),
  uploadedBy: one(users, { fields: [mediaAssets.uploadedBy], references: [users.id] }),
}));

export const instagramAccountsRelations = relations(instagramAccounts, ({ one, many }) => ({
  organization: one(organizations, { fields: [instagramAccounts.organizationId], references: [organizations.id] }),
  posts: many(posts),
  metrics: many(analyticsMetrics),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  organization: one(organizations, { fields: [posts.organizationId], references: [organizations.id] }),
  instagramAccount: one(instagramAccounts, { fields: [posts.instagramAccountId], references: [instagramAccounts.id] }),
  createdBy: one(users, { fields: [posts.createdBy], references: [users.id] }),
}));

export const analyticsMetricsRelations = relations(analyticsMetrics, ({ one }) => ({
  organization: one(organizations, { fields: [analyticsMetrics.organizationId], references: [organizations.id] }),
  instagramAccount: one(instagramAccounts, { fields: [analyticsMetrics.instagramAccountId], references: [instagramAccounts.id] }),
}));

export const aiReportsRelations = relations(aiReports, ({ one }) => ({
  organization: one(organizations, { fields: [aiReports.organizationId], references: [organizations.id] }),
  generatedBy: one(users, { fields: [aiReports.generatedBy], references: [users.id] }),
}));

// Insert schemas
export const insertOrganizationSchema = createInsertSchema(organizations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertUserOrganizationSchema = createInsertSchema(userOrganizations).omit({ id: true, createdAt: true });
export const insertCreatorSchema = createInsertSchema(creators).omit({ id: true, createdAt: true, updatedAt: true });
export const insertChatSchema = createInsertSchema(chats).omit({ id: true, createdAt: true, updatedAt: true });
export const insertChatMemberSchema = createInsertSchema(chatMembers).omit({ id: true, joinedAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });
export const insertMediaAssetSchema = createInsertSchema(mediaAssets).omit({ id: true, createdAt: true });
export const insertInstagramAccountSchema = createInsertSchema(instagramAccounts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPostSchema = createInsertSchema(posts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAnalyticsMetricSchema = createInsertSchema(analyticsMetrics).omit({ id: true, createdAt: true });
export const insertAIReportSchema = createInsertSchema(aiReports).omit({ id: true, createdAt: true });

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type UserOrganization = typeof userOrganizations.$inferSelect;
export type InsertUserOrganization = z.infer<typeof insertUserOrganizationSchema>;
export type Creator = typeof creators.$inferSelect;
export type InsertCreator = z.infer<typeof insertCreatorSchema>;
export type Chat = typeof chats.$inferSelect;
export type InsertChat = z.infer<typeof insertChatSchema>;
export type ChatMember = typeof chatMembers.$inferSelect;
export type InsertChatMember = z.infer<typeof insertChatMemberSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type MediaAsset = typeof mediaAssets.$inferSelect;
export type InsertMediaAsset = z.infer<typeof insertMediaAssetSchema>;
export type InstagramAccount = typeof instagramAccounts.$inferSelect;
export type InsertInstagramAccount = z.infer<typeof insertInstagramAccountSchema>;
export type Post = typeof posts.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type AnalyticsMetric = typeof analyticsMetrics.$inferSelect;
export type InsertAnalyticsMetric = z.infer<typeof insertAnalyticsMetricSchema>;
export type AIReport = typeof aiReports.$inferSelect;
export type InsertAIReport = z.infer<typeof insertAIReportSchema>;
