import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";

const router = Router();

router.get('/:orgId/metrics', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { orgId } = req.params;
    const demoMode = req.query.demo === 'true';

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
});

router.get('/:orgId/demo', isAuthenticated, async (req: any, res) => {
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
});

router.post('/:orgId/manual-entry', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { orgId } = req.params;
    const { followers, following, posts, impressions, reach, engagement, engagementRate } = req.body;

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
        source: 'manual_entry',
        enteredBy: userId,
        enteredAt: new Date().toISOString()
      }
    };

    const metrics = await storage.createAnalyticsMetric(metricsData);
    res.json(metrics);
  } catch (error) {
    console.error("Error creating manual metrics:", error);
    res.status(500).json({ message: "Failed to save manual metrics" });
  }
});

router.post('/:orgId/metrics', isAuthenticated, async (req: any, res) => {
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
    const dailyGrowth = Math.floor(Math.random() * 50) - 10; // -10 to +40 daily growth
    const followers = baseFollowers + (29 - i) * 15 + dailyGrowth;

    const posts = Math.floor(Math.random() * 3) + (i % 7 === 0 ? 2 : 0); // More posts on "weekends"
    const impressions = posts > 0 ? Math.floor(Math.random() * 5000) + 2000 : Math.floor(Math.random() * 1000);
    const reach = Math.floor(impressions * (0.6 + Math.random() * 0.3)); // 60-90% of impressions
    const engagement = Math.floor(reach * (0.03 + Math.random() * 0.05)); // 3-8% engagement rate
    const engagementRate = reach > 0 ? (engagement / reach * 100) : 0;

    metrics.push({
      id: `demo-${i}`,
      organizationId: 'demo-org',
      instagramAccountId: 'demo-ig-account',
      date: date.toISOString(),
      followers,
      following: 850 + Math.floor(Math.random() * 20),
      posts: 156 + (29 - i), // Total posts growing
      impressions,
      reach,
      engagement,
      engagementRate: Math.round(engagementRate * 100) / 100,
      metadata: {
        source: 'demo_data',
        profileVisits: Math.floor(Math.random() * 500) + 200,
        websiteClicks: Math.floor(Math.random() * 100) + 50,
        storyViews: Math.floor(Math.random() * 300) + 100,
        storyCompletionRate: Math.random() * 20 + 60, // 60-80%
        topPost: posts > 0 ? {
          caption: "Check out this amazing sunset! 🌅 #photography #sunset #nature",
          likes: Math.floor(engagement * 0.8),
          comments: Math.floor(engagement * 0.2),
          saves: Math.floor(engagement * 0.15)
        } : null
      },
      createdAt: date.toISOString()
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
          "Your follower growth is accelerating this month"
        ],
        topHashtags: ["#photography", "#sunset", "#nature", "#lifestyle", "#inspiration"]
      }
    }
  };
}

export default router;
