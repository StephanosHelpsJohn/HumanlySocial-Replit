import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { Server as SocketIOServer } from "socket.io";
import { insertCreatorSchema, insertMessageSchema, insertMediaAssetSchema, insertPostSchema } from "@shared/schema";
import { seedDummyData } from "./seedData";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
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
          defaultOrg = existingOrgs.find(org => org.slug === slug);
        } catch (error) {
          // Continue if search fails
        }
        
        // Create if doesn't exist
        if (!defaultOrg) {
          try {
            defaultOrg = await storage.createOrganization({
              name: "My Organization",
              slug,
              description: "Your default organization",
              settings: {}
            });
          } catch (error) {
            // If creation fails due to duplicate, try to find it again
            const existingOrgs = await storage.getAllOrganizations();
            defaultOrg = existingOrgs.find(org => org.slug === slug);
          }
        }
        
        if (defaultOrg) {
          // Check if user is already a member
          const existingMembership = await storage.getUserOrganization(userId, defaultOrg.id);
          if (!existingMembership) {
            await storage.createUserOrganization({
              userId,
              organizationId: defaultOrg.id,
              role: 'org_admin'
            });
          }
          
          userOrgs = await storage.getUserOrganizations(userId);
        }
      }
      
      const orgs = await Promise.all(
        userOrgs.map(async (userOrg) => {
          const org = await storage.getOrganization(userOrg.organizationId);
          return { ...org, role: userOrg.role };
        })
      );

      res.json({ ...user, organizations: orgs });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Admin seed data endpoint
  app.post('/api/admin/seed-data', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const result = await seedDummyData(userId);
      res.json({ 
        message: "Demo data created successfully",
        data: result 
      });
    } catch (error) {
      console.error("Error seeding data:", error);
      res.status(500).json({ message: "Failed to create demo data" });
    }
  });

  // Organization routes
  app.get('/api/organizations/:id', isAuthenticated, async (req: any, res) => {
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
  app.get('/api/analytics/:orgId/metrics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const metrics = await storage.getAnalyticsMetrics(orgId);
      const latestMetrics = await storage.getLatestMetrics(orgId);

      res.json({ metrics, latest: latestMetrics });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.post('/api/analytics/:orgId/metrics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access and admin role
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg || !['org_admin', 'manager'].includes(userOrg.role)) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Mock Instagram API data for MVP
      const mockMetrics = {
        organizationId: orgId,
        date: new Date(),
        followers: Math.floor(Math.random() * 1000) + 24000,
        following: Math.floor(Math.random() * 500) + 1200,
        posts: Math.floor(Math.random() * 20) + 120,
        impressions: Math.floor(Math.random() * 10000) + 50000,
        reach: Math.floor(Math.random() * 8000) + 40000,
        engagement: Math.floor(Math.random() * 2000) + 2000,
        engagementRate: (Math.random() * 2 + 3).toFixed(2),
        metadata: {}
      };

      const metric = await storage.createAnalyticsMetric(mockMetrics);
      res.json(metric);
    } catch (error) {
      console.error("Error creating metrics:", error);
      res.status(500).json({ message: "Failed to create metrics" });
    }
  });

  // Creator routes
  app.get('/api/creators/:orgId', isAuthenticated, async (req: any, res) => {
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
      if (skills) filters.skills = (skills as string).split(',');
      if (minRate) filters.minRate = parseFloat(minRate as string);
      if (maxRate) filters.maxRate = parseFloat(maxRate as string);

      const creators = await storage.searchCreators(orgId, filters);
      res.json(creators);
    } catch (error) {
      console.error("Error fetching creators:", error);
      res.status(500).json({ message: "Failed to fetch creators" });
    }
  });

  app.post('/api/creators/:orgId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg) {
        return res.status(403).json({ message: "Access denied" });
      }

      const creatorData = insertCreatorSchema.parse({ ...req.body, organizationId: orgId });
      const creator = await storage.createCreator(creatorData);
      res.json(creator);
    } catch (error) {
      console.error("Error creating creator:", error);
      res.status(500).json({ message: "Failed to create creator" });
    }
  });

  // Chat routes
  app.get('/api/chats/:orgId', isAuthenticated, async (req: any, res) => {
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

  app.get('/api/chats/:chatId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { chatId } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      // Check if user has access to this chat
      const members = await storage.getChatMembers(chatId);
      const hasAccess = members.some(member => member.userId === userId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      const messages = await storage.getMessages(chatId, parseInt(limit as string), parseInt(offset as string));
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/chats/:chatId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { chatId } = req.params;

      // Check if user has access to this chat
      const members = await storage.getChatMembers(chatId);
      const hasAccess = members.some(member => member.userId === userId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      const messageData = insertMessageSchema.parse({
        ...req.body,
        chatId,
        senderId: userId
      });

      const message = await storage.createMessage(messageData);
      res.json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  // Media routes
  app.get('/api/media/:orgId', isAuthenticated, async (req: any, res) => {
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

  // Object storage routes for protected files
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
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
      return res.status(400).json({ error: "mediaURL and organizationId are required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      // Check access
      const userOrg = await storage.getUserOrganization(userId, req.body.organizationId);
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
        filename: req.body.filename || 'uploaded-file',
        originalName: req.body.originalName || req.body.filename || 'uploaded-file',
        mimeType: req.body.mimeType || 'application/octet-stream',
        size: req.body.size || 0,
        url: objectPath,
        tags: req.body.tags || [],
        metadata: req.body.metadata || {}
      });

      const media = await storage.createMediaAsset(mediaData);

      res.status(200).json({
        objectPath: objectPath,
        media: media
      });
    } catch (error) {
      console.error("Error setting media:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instagram posts routes
  app.get('/api/posts/:orgId', isAuthenticated, async (req: any, res) => {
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

  app.post('/api/posts/:orgId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { orgId } = req.params;

      // Check access
      const userOrg = await storage.getUserOrganization(userId, orgId);
      if (!userOrg || !['org_admin', 'manager', 'contributor'].includes(userOrg.role)) {
        return res.status(403).json({ message: "Access denied" });
      }

      const postData = insertPostSchema.parse({
        ...req.body,
        organizationId: orgId,
        createdBy: userId
      });

      const post = await storage.createPost(postData);

      // Mock Instagram posting for MVP
      if (req.body.publishNow) {
        setTimeout(async () => {
          await storage.updatePost(post.id, {
            status: 'published',
            publishedAt: new Date(),
            igPostId: `mock_${Date.now()}`
          });
        }, 2000);
      }

      res.json(post);
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  // AI Reports routes
  app.get('/api/ai-reports/:orgId', isAuthenticated, async (req: any, res) => {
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

  app.post('/api/ai-reports/:orgId/generate', isAuthenticated, async (req: any, res) => {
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
        "Hashtag #sustainability performed 40% better than average"
      ];

      const mockRecommendations = [
        "Consider posting more behind-the-scenes content",
        "Increase use of trending hashtags related to sustainability",
        "Schedule posts during peak engagement hours"
      ];

      const reportData = {
        organizationId: orgId,
        type: type || 'weekly_analysis',
        title: `${type === 'content_strategy' ? 'Content Strategy' : 'Weekly Analytics'} Report`,
        content: `This is a mock AI-generated report for ${type === 'content_strategy' ? 'content strategy planning' : 'analytics analysis'}.`,
        insights: mockInsights,
        recommendations: mockRecommendations,
        generatedBy: userId
      };

      const report = await storage.createAIReport(reportData);
      res.json(report);
    } catch (error) {
      console.error("Error generating AI report:", error);
      res.status(500).json({ message: "Failed to generate AI report" });
    }
  });

  // Admin seeding endpoint
  app.post('/api/admin/seed-data', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Only allow seeding for development/testing
      if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({ message: "Seeding not allowed in production" });
      }

      console.log(`User ${userId} is seeding dummy data...`);
      const result = await seedDummyData();
      
      if (result.success) {
        res.json({ 
          message: "Dummy data seeded successfully!", 
          organizationId: result.organizationId 
        });
      } else {
        res.status(500).json({ 
          message: "Failed to seed dummy data", 
          error: result.error 
        });
      }
    } catch (error) {
      console.error("Error in seeding endpoint:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Content Strategy Generation endpoint
  app.post('/api/content-strategy/generate', isAuthenticated, async (req: any, res) => {
    try {
      const openai = new (await import('openai')).default({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const formData = req.body;
      
      // Create comprehensive prompt from questionnaire data
      const prompt = `Create a comprehensive social media content strategy based on the following business information:

BUSINESS OVERVIEW:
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
- Open to Experimenting: ${formData.openToExperimenting}

Please create a detailed, actionable social media content strategy that includes:
1. Executive Summary
2. Content Pillars & Themes
3. Platform-Specific Strategy
4. Content Calendar Framework
5. Engagement Tactics
6. Success Metrics & KPIs
7. Implementation Timeline
8. Budget Allocation Recommendations

Format the response as a professional strategy document with clear sections and actionable recommendations.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are an expert social media strategist who creates comprehensive, actionable content strategies for businesses. Your strategies should be detailed, practical, and tailored to the specific business needs provided."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: 4000,
        temperature: 0.7,
      });

      const strategy = response.choices[0].message.content;
      
      res.json({ strategy });
    } catch (error) {
      console.error("Error generating content strategy:", error);
      res.status(500).json({ 
        message: "Failed to generate content strategy",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  const httpServer = createServer(app);

  // Setup WebSocket for real-time messaging
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_chat', (chatId) => {
      socket.join(chatId);
    });

    socket.on('leave_chat', (chatId) => {
      socket.leave(chatId);
    });

    socket.on('send_message', async (data) => {
      try {
        const message = await storage.createMessage(data);
        io.to(data.chatId).emit('new_message', message);
      } catch (error) {
        console.error('Error sending message:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  return httpServer;
}
