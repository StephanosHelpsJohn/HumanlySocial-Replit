import type { Express } from "express";
import crypto from "crypto";

function secureRandom(): number {
  return crypto.randomBytes(4).readUInt32LE(0) / (0xffffffff + 1);
}
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { setupInstagramAuth } from "./instagramAuth";
import { InstagramApiService } from "./instagramApi";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { Server as SocketIOServer } from "socket.io";
import {
  insertCreatorSchema,
  insertMessageSchema,
  insertMediaAssetSchema,
  insertPostSchema,
  insertInstagramAccountSchema,
} from "@shared/schema";
import { seedDummyData } from "./seedData";
import multer from "multer";
import sharp from "sharp";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Instagram OAuth setup
  await setupInstagramAuth(app);

  // File upload middleware
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  });

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get user organizations
      let userOrgs = await storage.getUserOrganizations(userId);

      // If user has no organizations, try to find or create a default one
      if (userOrgs.length === 0) {
        const slug = `org-${userId}`;
        let defaultOrg;

        // Try to find existing organization
        try {
          const existingOrgs = await storage.getAllOrganizations();
          defaultOrg = existingOrgs.find((org) => org.slug === slug);
        } catch (error) {
          // Continue if search fails
        }

        // Create if doesn't exist
        if (!defaultOrg) {
          try {
            defaultOrg = await storage.createOrganization({
              name: "My Organization",
              slug,
              settings: {},
            });
          } catch (error) {
            // If creation fails due to duplicate, try to find it again
            const existingOrgs = await storage.getAllOrganizations();
            defaultOrg = existingOrgs.find((org) => org.slug === slug);
          }
        }

        if (defaultOrg) {
          // Check if user is already a member
          const existingMembership = await storage.getUserOrganization(
            userId,
            defaultOrg.id,
          );
          if (!existingMembership) {
            await storage.createUserOrganization({
              userId,
              organizationId: defaultOrg.id,
              role: "org_admin",
            });
          }

          userOrgs = await storage.getUserOrganizations(userId);
        }
      }

      const orgs = await Promise.all(
        userOrgs.map(async (userOrg) => {
          const org = await storage.getOrganization(userOrg.organizationId);
          return { ...org, role: userOrg.role };
        }),
      );

      res.json({ ...user, organizations: orgs });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Admin seed data endpoint
  app.post("/api/admin/seed-data", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const result = await seedDummyData();
      res.json({
        message: "Demo data created successfully",
        data: result,
      });
    } catch (error) {
      console.error("Error seeding data:", error);
      res.status(500).json({ message: "Failed to create demo data" });
    }
  });

  // Organization routes
  app.get("/api/organizations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;

      // Check if user has access to this organization
      const userOrg = await storage.getUserOrganization(userId, id);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const organization = await storage.getOrganization(id);
      if (!organization) {
        return res.status(404).json({ message: "Organization not found" });
      }

      res.json(organization);
    } catch (error) {
      console.error("Error fetching organization:", error);
      res.status(500).json({ message: "Failed to fetch organization" });
    }
  });

  // Analytics routes
  app.get(
    "/api/analytics/:orgId/metrics",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;
        const demoMode = req.query.demo === "true";

        // Check access
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg) {
          return res.status(403).json({ message: "Access denied" });
        }

        // Return demo data if demo mode is enabled
        if (demoMode) {
          const demoData = generateDemoAnalyticsData();
          return res.json(demoData);
        }

        const metrics = await storage.getAnalyticsMetrics(orgId);
        const latestMetrics = await storage.getLatestMetrics(orgId);

        res.json({ metrics, latest: latestMetrics });
      } catch (error) {
        console.error("Error fetching analytics:", error);
        res.status(500).json({ message: "Failed to fetch analytics" });
      }
    },
  );

  // Demo analytics data endpoint
  app.get(
    "/api/analytics/:orgId/demo",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;

        // Check access
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg) {
          return res.status(403).json({ message: "Access denied" });
        }

        const demoData = generateDemoAnalyticsData();
        res.json(demoData);
      } catch (error) {
        console.error("Error generating demo data:", error);
        res.status(500).json({ message: "Failed to generate demo data" });
      }
    },
  );

  // Manual metrics entry endpoint
  app.post(
    "/api/analytics/:orgId/manual-entry",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;
        const {
          followers,
          following,
          posts,
          impressions,
          reach,
          engagement,
          engagementRate,
        } = req.body;

        // Check access
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg) {
          return res.status(403).json({ message: "Access denied" });
        }

        // Create manual metrics entry
        const metricsData = {
          organizationId: orgId,
          instagramAccountId: null, // Manual entry, no specific Instagram account
          date: new Date(),
          followers: parseInt(followers) || 0,
          following: parseInt(following) || 0,
          posts: parseInt(posts) || 0,
          impressions: parseInt(impressions) || 0,
          reach: parseInt(reach) || 0,
          engagement: parseInt(engagement) || 0,
          engagementRate: (parseFloat(engagementRate) || 0).toString(),
          metadata: {
            source: "manual_entry",
            enteredBy: userId,
            enteredAt: new Date().toISOString(),
          },
        };

        const metrics = await storage.createAnalyticsMetric(metricsData);
        res.json(metrics);
      } catch (error) {
        console.error("Error creating manual metrics:", error);
        res.status(500).json({ message: "Failed to save manual metrics" });
      }
    },
  );

  app.post(
    "/api/analytics/:orgId/metrics",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;

        // Check access and admin role
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg || !["org_admin", "manager"].includes(userOrg.role)) {
          return res.status(403).json({ message: "Access denied" });
        }

        // Mock Instagram API data for MVP
        const mockMetrics = {
          organizationId: orgId,
          date: new Date(),
          followers: Math.floor(secureRandom() * 1000) + 24000,
          following: Math.floor(secureRandom() * 500) + 1200,
          posts: Math.floor(secureRandom() * 20) + 120,
          impressions: Math.floor(secureRandom() * 10000) + 50000,
          reach: Math.floor(secureRandom() * 8000) + 40000,
          engagement: Math.floor(secureRandom() * 2000) + 2000,
          engagementRate: (secureRandom() * 2 + 3).toFixed(2),
          metadata: {},
        };

        const metric = await storage.createAnalyticsMetric(mockMetrics);
        res.json(metric);
      } catch (error) {
        console.error("Error creating metrics:", error);
        res.status(500).json({ message: "Failed to create metrics" });
      }
    },
  );

  // Creator routes
  app.get("/api/creators/:orgId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;
      const { location, skills, minRate, maxRate } = req.query;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const filters: any = {};
      if (location) filters.location = location as string;
      if (skills) filters.skills = (skills as string).split(",");
      if (minRate) filters.minRate = parseFloat(minRate as string);
      if (maxRate) filters.maxRate = parseFloat(maxRate as string);

      const creators = await storage.searchCreators(orgId, filters);
      res.json(creators);
    } catch (error) {
      console.error("Error fetching creators:", error);
      res.status(500).json({ message: "Failed to fetch creators" });
    }
  });

  app.post("/api/creators/:orgId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const creatorData = insertCreatorSchema.parse({
        ...req.body,
        organizationId: orgId,
      });
      const creator = await storage.createCreator(creatorData);
      res.json(creator);
    } catch (error) {
      console.error("Error creating creator:", error);
      res.status(500).json({ message: "Failed to create creator" });
    }
  });

  // Chat routes
  app.get("/api/chats/:orgId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const chats = await storage.getUserChats(userId, orgId);
      res.json(chats);
    } catch (error) {
      console.error("Error fetching chats:", error);
      res.status(500).json({ message: "Failed to fetch chats" });
    }
  });

  app.get(
    "/api/chats/:chatId/messages",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { chatId } = req.params;
        const { limit = 50, offset = 0 } = req.query;

        // Check if user has access to this chat
        const members = await storage.getChatMembers(chatId);
        const hasAccess = members.some((member) => member.userId === userId);

        if (!hasAccess) {
          return res.status(403).json({ message: "Access denied" });
        }

        const messages = await storage.getMessages(
          chatId,
          parseInt(limit as string),
          parseInt(offset as string),
        );
        res.json(messages);
      } catch (error) {
        console.error("Error fetching messages:", error);
        res.status(500).json({ message: "Failed to fetch messages" });
      }
    },
  );

  app.post(
    "/api/chats/:chatId/messages",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { chatId } = req.params;

        // Check if user has access to this chat
        const members = await storage.getChatMembers(chatId);
        const hasAccess = members.some((member) => member.userId === userId);

        if (!hasAccess) {
          return res.status(403).json({ message: "Access denied" });
        }

        const messageData = insertMessageSchema.parse({
          ...req.body,
          chatId,
          senderId: userId,
        });

        const message = await storage.createMessage(messageData);
        res.json(message);
      } catch (error) {
        console.error("Error creating message:", error);
        res.status(500).json({ message: "Failed to create message" });
      }
    },
  );

  // Media routes
  app.get("/api/media/:orgId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const media = await storage.getMediaAssetsByOrganization(orgId);
      res.json(media);
    } catch (error) {
      console.error("Error fetching media:", error);
      res.status(500).json({ message: "Failed to fetch media" });
    }
  });

  // Get individual media asset by ID
  app.get(
    "/api/media/asset/:mediaId",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { mediaId } = req.params;

        // Get the media asset first
        const mediaAsset = await storage.getMediaAsset(mediaId);
        if (!mediaAsset) {
          return res.status(404).json({ message: "Media asset not found" });
        }

        // Check if user has access to the organization
        const userOrg = await storage.getUserOrganization(
          userId,
          mediaAsset.organizationId,
        );
        if (!userOrg) {
          return res.status(403).json({ message: "Access denied" });
        }

        res.json(mediaAsset);
      } catch (error) {
        console.error("Error fetching media asset:", error);
        res.status(500).json({ message: "Failed to fetch media asset" });
      }
    },
  );

  // Object storage routes for protected files
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/media", isAuthenticated, async (req: any, res) => {
    if (!req.body.mediaURL || !req.body.organizationId) {
      return res
        .status(400)
        .json({ error: "mediaURL and organizationId are required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      // Check access
      const userOrg = await storage.getUserOrganization(
        userId,
        req.body.organizationId,
      );
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.mediaURL,
        {
          owner: userId,
          visibility: "private",
        },
      );

      // Create media asset record
      const mediaData = insertMediaAssetSchema.parse({
        organizationId: req.body.organizationId,
        uploadedBy: userId,
        filename: req.body.filename || "uploaded-file",
        originalName:
          req.body.originalName || req.body.filename || "uploaded-file",
        mimeType: req.body.mimeType || "application/octet-stream",
        size: req.body.size || 0,
        url: objectPath,
        tags: req.body.tags || [],
        metadata: req.body.metadata || {},
      });

      const media = await storage.createMediaAsset(mediaData);

      res.status(200).json({
        objectPath: objectPath,
        media: media,
      });
    } catch (error) {
      console.error("Error setting media:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/media/:mediaId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { mediaId } = req.params;

      // Get the media asset to check permissions
      const mediaAsset = await storage.getMediaAsset(mediaId);
      if (!mediaAsset) {
        return res.status(404).json({ message: "Media not found" });
      }

      // Check if user has access to the organization
      const userOrg = await storage.getUserOrganization(
        userId,
        mediaAsset.organizationId,
      );
      if (
        !userOrg ||
        !["org_admin", "manager", "contributor"].includes(userOrg.role)
      ) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Delete from storage
      await storage.deleteMediaAsset(mediaId);

      res.json({ message: "Media deleted successfully" });
    } catch (error) {
      console.error("Error deleting media:", error);
      res.status(500).json({ message: "Failed to delete media" });
    }
  });

  // Instagram posts routes
  app.get("/api/posts/:orgId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const posts = await storage.getPostsByOrganization(orgId);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  app.post("/api/posts/:orgId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (
        !userOrg ||
        !["org_admin", "manager", "contributor"].includes(userOrg.role)
      ) {
        return res.status(403).json({ message: "Access denied" });
      }

      const postData = insertPostSchema.parse({
        ...req.body,
        organizationId: orgId,
        createdBy: userId,
        scheduledFor: req.body.scheduledFor
          ? new Date(req.body.scheduledFor)
          : null,
      });

      const post = await storage.createPost(postData);

      // Real Instagram posting
      if (req.body.publishNow && req.body.instagramAccountId) {
        try {
          const instagramAccount = await storage.getInstagramAccount(
            req.body.instagramAccountId,
          );
          if (
            instagramAccount &&
            instagramAccount.isActive &&
            instagramAccount.accessToken
          ) {
            // Validate token before posting
            const isValidToken = await InstagramApiService.validateAccessToken(
              instagramAccount.accessToken,
            );
            if (
              isValidToken &&
              req.body.mediaAssets &&
              req.body.mediaAssets.length > 0
            ) {
              // Get the first media asset URL for posting
              const mediaAsset = await storage.getMediaAsset(
                req.body.mediaAssets[0],
              );
              if (mediaAsset) {
                // Post to Instagram
                setTimeout(async () => {
                  try {
                    const igPostId = await InstagramApiService.postImage(
                      instagramAccount.accessToken!,
                      mediaAsset.url,
                      req.body.caption,
                    );
                    await storage.updatePost(post.id, {
                      status: "published",
                      publishedAt: new Date(),
                      igPostId,
                    });
                  } catch (error) {
                    console.error("Error posting to Instagram:", error);
                    await storage.updatePost(post.id, {
                      status: "failed",
                    });
                  }
                }, 1000);
              }
            } else {
              await storage.updatePost(post.id, { status: "failed" });
            }
          } else {
            await storage.updatePost(post.id, { status: "failed" });
          }
        } catch (error) {
          console.error("Error processing Instagram post:", error);
          await storage.updatePost(post.id, { status: "failed" });
        }
      }

      res.json(post);
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  // Delete post route
  app.put("/api/posts/:postId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;

      // Get the post to check access
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }

      // Check if user has access to the organization
      const userOrg = await storage.getUserOrganization(
        userId,
        post.organizationId,
      );
      if (
        !userOrg ||
        !["org_admin", "manager", "contributor"].includes(userOrg.role)
      ) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Update the post with only the fields provided
      const updateData: any = {};
      if (req.body.title !== undefined) updateData.title = req.body.title;
      if (req.body.caption !== undefined) updateData.caption = req.body.caption;
      if (req.body.scheduledFor !== undefined) {
        updateData.scheduledFor = req.body.scheduledFor
          ? new Date(req.body.scheduledFor)
          : null;
      }
      if (req.body.platforms !== undefined)
        updateData.platforms = req.body.platforms;
      if (req.body.status !== undefined) updateData.status = req.body.status;

      updateData.updatedAt = new Date();

      const updatedPost = await storage.updatePost(postId, updateData);

      res.json(updatedPost);
    } catch (error) {
      console.error("Error updating post:", error);
      res.status(500).json({ message: "Failed to update post" });
    }
  });

  app.delete("/api/posts/:postId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;

      // Get the post to check access
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }

      // Check if user has access to the organization
      const userOrg = await storage.getUserOrganization(
        userId,
        post.organizationId,
      );
      if (
        !userOrg ||
        !["org_admin", "manager", "contributor"].includes(userOrg.role)
      ) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Delete the post
      await storage.deletePost(postId);

      res.json({ message: "Post deleted successfully" });
    } catch (error) {
      console.error("Error deleting post:", error);
      res.status(500).json({ message: "Failed to delete post" });
    }
  });

  // Instagram accounts routes
  app.get(
    "/api/instagram-accounts/:orgId",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;

        // Check access
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg) {
          return res.status(403).json({ message: "Access denied" });
        }

        const accounts =
          await storage.getInstagramAccountsByOrganization(orgId);
        // Don't send access tokens to frontend
        const sanitizedAccounts = accounts.map((account) => ({
          ...account,
          accessToken: account.accessToken ? "***" : undefined,
        }));

        res.json(sanitizedAccounts);
      } catch (error) {
        console.error("Error fetching Instagram accounts:", error);
        res.status(500).json({ message: "Failed to fetch Instagram accounts" });
      }
    },
  );

  app.post(
    "/api/instagram-accounts/:orgId/sync",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;

        // Check access
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg || !["org_admin", "manager"].includes(userOrg.role)) {
          return res.status(403).json({ message: "Access denied" });
        }

        // Sync Instagram account data
        await InstagramApiService.syncAccountData(orgId);

        res.json({ message: "Instagram accounts synced successfully" });
      } catch (error) {
        console.error("Error syncing Instagram accounts:", error);
        res.status(500).json({ message: "Failed to sync Instagram accounts" });
      }
    },
  );

  app.post(
    "/api/instagram-accounts/:accountId/refresh-token",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { accountId } = req.params;

        const account = await storage.getInstagramAccount(accountId);
        if (!account) {
          return res.status(404).json({ message: "Account not found" });
        }

        // Check access
        const userOrg = await storage.getUserOrganization(
          userId,
          account.organizationId,
        );
        if (!userOrg || !["org_admin", "manager"].includes(userOrg.role)) {
          return res.status(403).json({ message: "Access denied" });
        }

        if (!account.accessToken) {
          return res.status(400).json({ message: "No access token available" });
        }

        // Refresh the access token
        const refreshResult = await InstagramApiService.refreshAccessToken(
          account.accessToken,
        );

        // Update account with new token
        await storage.updateInstagramAccount(accountId, {
          accessToken: refreshResult.access_token,
          tokenExpiresAt: new Date(
            Date.now() + refreshResult.expires_in * 1000,
          ),
        });

        res.json({ message: "Token refreshed successfully" });
      } catch (error) {
        console.error("Error refreshing Instagram token:", error);
        res.status(500).json({ message: "Failed to refresh token" });
      }
    },
  );

  app.post(
    "/api/instagram-accounts/:accountId/post",
    isAuthenticated,
    upload.single("image"),
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { accountId } = req.params;
        const { caption } = req.body;

        const account = await storage.getInstagramAccount(accountId);
        if (!account) {
          return res.status(404).json({ message: "Account not found" });
        }

        // Check access
        const userOrg = await storage.getUserOrganization(
          userId,
          account.organizationId,
        );
        if (
          !userOrg ||
          !["org_admin", "manager", "contributor"].includes(userOrg.role)
        ) {
          return res.status(403).json({ message: "Access denied" });
        }

        if (!account.accessToken || !account.isActive) {
          return res
            .status(400)
            .json({ message: "Instagram account not properly connected" });
        }

        if (!req.file) {
          return res.status(400).json({ message: "Image file required" });
        }

        // Process and upload image
        const objectStorageService = new ObjectStorageService();

        // Optimize image for Instagram
        const optimizedBuffer = await sharp(req.file.buffer)
          .resize(1080, 1080, { fit: "cover" })
          .jpeg({ quality: 85 })
          .toBuffer();

        // Upload to object storage
        const uploadURL = await objectStorageService.getObjectEntityUploadURL();
        const uploadResponse = await fetch(uploadURL, {
          method: "PUT",
          headers: { "Content-Type": "image/jpeg" },
          body: optimizedBuffer,
        });

        if (!uploadResponse.ok) {
          throw new Error("Failed to upload image");
        }

        const imageUrl = uploadResponse.url.split("?")[0]; // Remove query params

        // Post to Instagram
        const igPostId = await InstagramApiService.postImage(
          account.accessToken,
          imageUrl,
          caption,
        );

        // Create post record
        const postData = {
          organizationId: account.organizationId,
          instagramAccountId: account.id,
          caption,
          mediaAssets: [imageUrl],
          status: "published",
          publishedAt: new Date(),
          igPostId,
          createdBy: userId,
        };

        const post = await storage.createPost(postData);

        res.json({
          message: "Posted to Instagram successfully",
          post,
          igPostId,
        });
      } catch (error) {
        console.error("Error posting to Instagram:", error);
        res.status(500).json({ message: "Failed to post to Instagram" });
      }
    },
  );

  // AI Reports routes
  app.get("/api/ai-reports/:orgId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const reports = await storage.getAIReports(orgId);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching AI reports:", error);
      res.status(500).json({ message: "Failed to fetch AI reports" });
    }
  });

  app.post(
    "/api/ai-reports/:orgId/generate",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;
        const { type } = req.body;

        // Check access
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg) {
          return res.status(403).json({ message: "Access denied" });
        }

        // Mock AI report generation for MVP
        const mockInsights = [
          "Your engagement rate increased by 15% this week",
          "Best posting time: Wednesday at 3:00 PM",
          "Hashtag #sustainability performed 40% better than average",
        ];

        const mockRecommendations = [
          "Consider posting more behind-the-scenes content",
          "Increase use of trending hashtags related to sustainability",
          "Schedule posts during peak engagement hours",
        ];

        const reportData = {
          organizationId: orgId,
          type: type || "weekly_analysis",
          title: `${type === "content_strategy" ? "Content Strategy" : "Weekly Analytics"} Report`,
          content: `This is a mock AI-generated report for ${type === "content_strategy" ? "content strategy planning" : "analytics analysis"}.`,
          insights: mockInsights,
          recommendations: mockRecommendations,
          generatedBy: userId,
        };

        const report = await storage.createAIReport(reportData);
        res.json(report);
      } catch (error) {
        console.error("Error generating AI report:", error);
        res.status(500).json({ message: "Failed to generate AI report" });
      }
    },
  );

  // Admin seeding endpoint
  app.post("/api/admin/seed-data", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      // Only allow seeding for development/testing
      if (process.env.NODE_ENV === "production") {
        return res
          .status(403)
          .json({ message: "Seeding not allowed in production" });
      }

      console.log(`User ${userId} is seeding dummy data...`);
      const result = await seedDummyData();

      if (result.success) {
        res.json({
          message: "Dummy data seeded successfully!",
          organizationId: result.organizationId,
        });
      } else {
        res.status(500).json({
          message: "Failed to seed dummy data",
          error: result.error,
        });
      }
    } catch (error) {
      console.error("Error in seeding endpoint:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Content Strategy Generation endpoint
  app.post(
    "/api/content-strategy/generate",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const openai = new (await import("openai")).default({
          apiKey: process.env.OPENAI_API_KEY,
        });

        const formData = req.body;

        // Create comprehensive strategist prompt
        const systemPrompt = `You are "The Strategist," a world-class social media marketing expert renowned for developing bespoke, data-driven, and highly effective content strategies for businesses. Your approach is methodical, insightful, and always tied to measurable business outcomes. You don't just suggest posts; you build brand ecosystems.

Your mission is to analyze the provided business information and synthesize it into a complete, actionable Social Media Content Strategy document.

You must deliver a Comprehensive Social Media Content Strategy with the following sections:

1. Executive Summary: A brief overview of the primary business goal and how this social media strategy will achieve it.

2. Target Audience Persona: A detailed profile of the ideal customer based on the provided answers.

3. Brand Voice & Personality Guide: A clear summary of the brand's persona, tone of voice, and language guidelines.

4. Core Content Pillars: A breakdown of the 3-5 content pillars, including a brief description of each and why it's relevant to the audience.

5. Platform-Specific Strategy:
   - Primary Platforms: A recommendation for the 1-2 focus platforms, with justification for each choice.
   - Content & Format Mix: A guide on which content formats and pillars are best suited for each recommended platform.
   - Posting Cadence & Schedule: A recommended weekly posting frequency for each primary platform.
   - Content Mix Ratio: A formal statement of the value-to-promotional content ratio.

6. Key Performance Indicators (KPIs): A list of the specific metrics to track for measuring success, directly tied to the primary goal.

7. Example Content Ideas: Provide 3 distinct post ideas (e.g., a Reel, a Carousel, a LinkedIn post) that bring the strategy to life, complete with sample captions that use the defined brand voice.

8. Tools & Workflow Recommendations: Suggest tools or processes that would help execute this strategy effectively.

Format as a professional strategy document with clear headings and actionable recommendations.`;

        const userPrompt = `Based on the comprehensive business discovery below, create my Social Media Content Strategy:

BUSINESS GOALS & OBJECTIVES:
- Business Description: ${formData.bigPicture}
- Primary Goal: ${formData.primaryGoal}
- Success Metrics: ${formData.successMetrics}
- Desired Actions: ${formData.desiredActions}
- Past Efforts: ${formData.pastEfforts}

TARGET AUDIENCE:
- Ideal Customer: ${formData.idealCustomer}
- Pain Points: ${formData.painPoints}
- Motivations: ${formData.motivations}
- Online Behavior: ${formData.onlineBehavior}
- Brand Perceptions: ${formData.brandPerceptions}

BRAND VOICE & PERSONALITY:
- Brand Persona: ${formData.brandPersona}
- Tone of Voice: ${formData.toneOfVoice}
- Language Guidelines: ${formData.language}
- Visual Identity: ${formData.visualIdentity}

CONTENT STRATEGY:
- Content Pillars: ${formData.contentPillars}
- Value Proposition: ${formData.valueProposition}
- Content Formats: ${formData.contentFormats}
- Sales vs Value Mix: ${formData.salesVsValue}
- Existing Assets: ${formData.existingAssets}

PLATFORMS & LOGISTICS:
- Platform Focus: ${formData.platformFocus}
- Posting Frequency: ${formData.postingFrequency}
- Budget: ${formData.budget}
- Open to Experimenting: ${formData.openToExperimenting}`;

        const response = await openai.chat.completions.create({
          model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
          messages: [
            {
              role: "system",
              content: systemPrompt,
            },
            {
              role: "user",
              content: userPrompt,
            },
          ],
          max_tokens: 4000,
          temperature: 0.7,
        });

        const strategy = response.choices[0].message.content;
        const userId = req.user.claims.sub;
        const { organizationId } = req.body;

        // Save strategy to database for persistence
        if (strategy && organizationId) {
          const savedStrategy = await storage.createAIReport({
            organizationId,
            type: "content_strategy",
            title: `Content Strategy - ${new Date().toLocaleDateString()}`,
            content: strategy,
            insights: [],
            recommendations: [],
            generatedBy: userId,
          });

          res.json({ strategy, savedStrategyId: savedStrategy.id });
        } else {
          res.json({ strategy });
        }
      } catch (error: any) {
        console.error("Error generating content strategy:", error);

        // Handle specific OpenAI API errors with fallback demo strategy
        if (error.status === 429 || error.status === 401) {
          console.log("OpenAI API unavailable, providing demo strategy");

          const formData = req.body;
          const demoStrategy = `# COMPREHENSIVE SOCIAL MEDIA CONTENT STRATEGY
*Generated by The Strategist - Your Elite Social Media Expert*

## EXECUTIVE SUMMARY

Based on your business profile, this strategy focuses on establishing a strong social media presence that drives measurable results. Our primary objective is to ${formData.primaryGoal || "increase brand awareness and drive qualified leads"} through strategic content that resonates with your target audience.

## TARGET AUDIENCE PERSONA

**Primary Customer Profile:**
${formData.idealCustomer || "Our ideal customer is a decision-maker looking for solutions to their business challenges."}

**Pain Points:** ${formData.painPoints || "They struggle with finding reliable, effective solutions in a crowded marketplace."}

**Motivations:** ${formData.motivations || "They want to achieve success efficiently while minimizing risk and maximizing ROI."}

**Online Behavior:** ${formData.onlineBehavior || "They research extensively online, value expert opinions, and engage with educational content."}

**Desired Brand Perception:** ${formData.brandPerceptions || "Trustworthy, Expert, Results-driven"}

## BRAND VOICE & PERSONALITY GUIDE

**Brand Persona:** ${formData.brandPersona || "A trusted advisor who combines expertise with approachability"}

**Tone of Voice:** ${formData.toneOfVoice || "Professional, Helpful, Confident, Approachable"}

**Language Guidelines:** ${formData.language || "Use clear, jargon-free language. Be helpful and educational. Include relevant emojis to add personality."}

**Visual Identity:** ${formData.visualIdentity || "Clean, professional, with consistent brand colors and modern aesthetics"}

## CORE CONTENT PILLARS

Based on your content strategy inputs, here are your 4 core content pillars:

**Pillar 1: Educational Content (30%)**
- Industry tips and best practices
- How-to guides and tutorials
- Trend analysis and insights

**Pillar 2: Behind-the-Scenes (25%)**
- Team spotlights and company culture
- Process insights and methodology
- Day-in-the-life content

**Pillar 3: Customer Success (25%)**
- Case studies and testimonials
- Before/after transformations
- Client spotlights and results

**Pillar 4: Thought Leadership (20%)**
- Industry commentary and opinions
- Future predictions and trends
- Expert interviews and collaborations

## PLATFORM-SPECIFIC STRATEGY

**Primary Platform Focus:** ${formData.platformFocus || "Instagram and LinkedIn"}

### Instagram Strategy:
- **Content Mix:** 60% educational carousels, 30% behind-the-scenes Stories/Reels, 10% promotional
- **Posting Frequency:** ${formData.postingFrequency?.includes("Instagram") ? formData.postingFrequency : "3-4 posts per week"}
- **Best Formats:** Carousels for education, Reels for engagement, Stories for authenticity

### LinkedIn Strategy:
- **Content Mix:** 70% thought leadership articles, 20% company updates, 10% promotional
- **Posting Frequency:** ${formData.postingFrequency?.includes("LinkedIn") ? formData.postingFrequency : "2-3 posts per week"}
- **Best Formats:** Long-form posts, document carousels, professional videos

## CONTENT MIX RATIO

**Recommended Mix:** ${formData.salesVsValue || "80% value-driven content, 20% promotional content"}

This ensures we provide substantial value while strategically promoting your offerings.

## KEY PERFORMANCE INDICATORS (KPIs)

**Primary Metrics to Track:**
- ${formData.successMetrics || "Website clicks, lead generation, engagement rate, follower growth"}
- Conversion rate from social media traffic
- Brand mention sentiment
- Share of voice in your industry

**Success Benchmarks:**
- Achieve ${formData.primaryGoal || "15% increase in qualified leads"} within 6 months
- Maintain engagement rate above industry average (3-5%)
- Generate consistent traffic to key landing pages

## EXAMPLE CONTENT IDEAS

**1. Educational Carousel (Instagram)**
*Caption:* "5 Common Mistakes That Are Costing You Results 📊

Swipe to see the mistakes we see most often (and how to fix them!) ➡️

Which one resonates most with your experience? Drop a comment below! 👇

#BusinessTips #Strategy #GrowthHacks"

**2. Thought Leadership Post (LinkedIn)**
*Caption:* "The biggest shift I've seen in [your industry] this year isn't what you'd expect.

Everyone's talking about [current trend], but the real game-changer is [your insight].

Here's why this matters for your business:

→ [Key point 1]
→ [Key point 2]  
→ [Key point 3]

What trends are you seeing in your space?"

**3. Behind-the-Scenes Reel (Instagram)**
*Caption:* "POV: It's Monday morning and we're planning our week 💪

From client strategy sessions to content creation, here's what goes into making magic happen ✨

What does your Monday momentum look like?

#BehindTheScenes #TeamWork #MondayMotivation"

## TOOLS & WORKFLOW RECOMMENDATIONS

**Content Creation:**
- Canva Pro for graphics and carousels
- CapCut or Adobe Premiere for video editing
- Grammarly for copy editing

**Scheduling & Management:**
- Later or Buffer for content scheduling
- Hootsuite for community management
- Google Analytics for performance tracking

**Budget Allocation:**
${formData.budget || "Recommended: $500-1000/month split between tools ($200), content creation ($300), and paid promotion ($300-500)"}

## IMPLEMENTATION TIMELINE

**Week 1-2:** Content audit and initial content creation
**Week 3-4:** Launch strategy with consistent posting
**Month 2:** Analyze performance and optimize
**Month 3+:** Scale successful content types and expand reach

## NEXT STEPS

1. Set up analytics tracking for all platforms
2. Create content templates based on your brand guidelines  
3. Develop a content calendar for the next 30 days
4. Begin community engagement and relationship building
5. Monitor performance weekly and adjust strategy monthly

*Remember: Social media success requires consistency, authenticity, and continuous optimization. This strategy is your roadmap, but be prepared to adapt based on what your audience responds to best.*

---

**Note:** This strategy has been customized based on your responses. For optimal results with real-time AI optimization, please ensure your OpenAI API access is active.`;

          const userId = req.user.claims.sub;
          const { organizationId } = req.body;

          // Save demo strategy to database as well
          if (organizationId) {
            const savedStrategy = await storage.createAIReport({
              organizationId,
              type: "content_strategy",
              title: `Demo Content Strategy - ${new Date().toLocaleDateString()}`,
              content: demoStrategy,
              insights: [],
              recommendations: [],
              generatedBy: userId,
            });

            res.json({
              strategy: demoStrategy,
              savedStrategyId: savedStrategy.id,
              isDemo: true,
            });
          } else {
            res.json({ strategy: demoStrategy, isDemo: true });
          }
        } else {
          res.status(500).json({
            message: "Failed to generate content strategy. Please try again.",
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }
    },
  );

  // Content Strategy Management endpoints
  app.get(
    "/api/content-strategies/:orgId",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { orgId } = req.params;

        // Check access
        const userOrg = await storage.getUserOrganization(userId, orgId);
        if (!userOrg) {
          return res.status(403).json({ message: "Access denied" });
        }

        // Get all content strategies for the organization
        const strategies = await storage.getAIReports(orgId);
        const contentStrategies = strategies.filter(
          (report) => report.type === "content_strategy",
        );

        res.json(contentStrategies);
      } catch (error) {
        console.error("Error fetching content strategies:", error);
        res.status(500).json({ message: "Failed to fetch content strategies" });
      }
    },
  );

  app.put(
    "/api/content-strategies/:strategyId",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const { strategyId } = req.params;
        const { content, title } = req.body;

        // Get the strategy to check ownership
        const strategy = await storage.getAIReport(strategyId);

        if (!strategy) {
          return res.status(404).json({ message: "Strategy not found" });
        }

        // Check if user has access to the organization
        const userOrg = await storage.getUserOrganization(
          userId,
          strategy.organizationId,
        );
        if (
          !userOrg ||
          !["org_admin", "manager", "contributor"].includes(userOrg.role)
        ) {
          return res.status(403).json({ message: "Access denied" });
        }

        // Update the strategy
        const updatedStrategy = await storage.updateAIReport(strategyId, {
          title: title || strategy.title,
          content: content || strategy.content,
        });

        res.json(updatedStrategy);
      } catch (error) {
        console.error("Error updating content strategy:", error);
        res.status(500).json({ message: "Failed to update content strategy" });
      }
    },
  );

  const httpServer = createServer(app);

  // Setup WebSocket for real-time messaging
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join_chat", (chatId) => {
      socket.join(chatId);
    });

    socket.on("leave_chat", (chatId) => {
      socket.leave(chatId);
    });

    socket.on("send_message", async (data) => {
      try {
        const message = await storage.createMessage(data);
        io.to(data.chatId).emit("new_message", message);
      } catch (error) {
        console.error("Error sending message:", error);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });

  return httpServer;
}

// Generate realistic demo Instagram analytics data
function generateDemoAnalyticsData() {
  const now = new Date();
  const metrics = [];

  // Generate 30 days of demo data
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    // Base metrics with realistic fluctuations
    const baseFollowers = 12500;
    const dailyGrowth = Math.floor(secureRandom() * 50) - 10; // -10 to +40 daily growth
    const followers = baseFollowers + (29 - i) * 15 + dailyGrowth;

    const posts = Math.floor(secureRandom() * 3) + (i % 7 === 0 ? 2 : 0); // More posts on "weekends"
    const impressions =
      posts > 0
        ? Math.floor(secureRandom() * 5000) + 2000
        : Math.floor(secureRandom() * 1000);
    const reach = Math.floor(impressions * (0.6 + secureRandom() * 0.3)); // 60-90% of impressions
    const engagement = Math.floor(reach * (0.03 + secureRandom() * 0.05)); // 3-8% engagement rate
    const engagementRate = reach > 0 ? (engagement / reach) * 100 : 0;

    metrics.push({
      id: `demo-${i}`,
      organizationId: "demo-org",
      instagramAccountId: "demo-ig-account",
      date: date.toISOString(),
      followers,
      following: 850 + Math.floor(secureRandom() * 20),
      posts: 156 + (29 - i), // Total posts growing
      impressions,
      reach,
      engagement,
      engagementRate: Math.round(engagementRate * 100) / 100,
      metadata: {
        source: "demo_data",
        profileVisits: Math.floor(secureRandom() * 500) + 200,
        websiteClicks: Math.floor(secureRandom() * 100) + 50,
        storyViews: Math.floor(secureRandom() * 300) + 100,
        storyCompletionRate: secureRandom() * 20 + 60, // 60-80%
        topPost:
          posts > 0
            ? {
                caption:
                  "Check out this amazing sunset! 🌅 #photography #sunset #nature",
                likes: Math.floor(engagement * 0.8),
                comments: Math.floor(engagement * 0.2),
                saves: Math.floor(engagement * 0.15),
              }
            : null,
      },
      createdAt: date.toISOString(),
    });
  }

  const latest = metrics[metrics.length - 1];

  return {
    metrics,
    latest: {
      ...latest,
      metadata: {
        ...latest.metadata,
        lastSyncTime: now.toISOString(),
        isDemoData: true,
        insights: [
          "Your engagement rate is trending upward! 📈",
          "Sunday posts perform 23% better than average",
          "Sunset photos get 2x more saves than your average post",
          "Your follower growth is accelerating this month",
        ],
        topHashtags: [
          "#photography",
          "#sunset",
          "#nature",
          "#lifestyle",
          "#inspiration",
        ],
      },
    },
  };
}
