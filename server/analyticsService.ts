import crypto from "crypto";

export class AnalyticsService {
  /**
   * Secure random number generator between 0 and 1
   * Replaces Math.random() with a cryptographically secure alternative
   */
  private static secureRandom(): number {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] / (0xffffffff + 1);
  }

  /**
   * Generate test metrics for an organization (MVP Mock)
   */
  static generateMockMetrics(orgId: string) {
    return {
      organizationId: orgId,
      date: new Date(),
      followers: Math.floor(this.secureRandom() * 1000) + 24000,
      following: Math.floor(this.secureRandom() * 500) + 1200,
      posts: Math.floor(this.secureRandom() * 20) + 120,
      impressions: Math.floor(this.secureRandom() * 10000) + 50000,
      reach: Math.floor(this.secureRandom() * 8000) + 40000,
      engagement: Math.floor(this.secureRandom() * 2000) + 2000,
      engagementRate: (this.secureRandom() * 2 + 3).toFixed(2),
      metadata: {}
    };
  }

  /**
   * Generate realistic demo Instagram analytics data
   */
  static generateDemoAnalyticsData() {
    const now = new Date();
    const metrics = [];

    // Generate 30 days of demo data
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      // Base metrics with realistic fluctuations
      const baseFollowers = 12500;
      const dailyGrowth = Math.floor(this.secureRandom() * 50) - 10; // -10 to +40 daily growth
      const followers = baseFollowers + (29 - i) * 15 + dailyGrowth;

      const posts = Math.floor(this.secureRandom() * 3) + (i % 7 === 0 ? 2 : 0); // More posts on "weekends"
      const impressions = posts > 0 ? Math.floor(this.secureRandom() * 5000) + 2000 : Math.floor(this.secureRandom() * 1000);
      const reach = Math.floor(impressions * (0.6 + this.secureRandom() * 0.3)); // 60-90% of impressions
      const engagement = Math.floor(reach * (0.03 + this.secureRandom() * 0.05)); // 3-8% engagement rate
      const engagementRate = reach > 0 ? (engagement / reach * 100) : 0;

      metrics.push({
        id: `demo-${i}`,
        organizationId: 'demo-org',
        instagramAccountId: 'demo-ig-account',
        date: date.toISOString(),
        followers,
        following: 850 + Math.floor(this.secureRandom() * 20),
        posts: 156 + (29 - i), // Total posts growing
        impressions,
        reach,
        engagement,
        engagementRate: Math.round(engagementRate * 100) / 100,
        metadata: {
          source: 'demo_data',
          profileVisits: Math.floor(this.secureRandom() * 500) + 200,
          websiteClicks: Math.floor(this.secureRandom() * 100) + 50,
          storyViews: Math.floor(this.secureRandom() * 300) + 100,
          storyCompletionRate: this.secureRandom() * 20 + 60, // 60-80%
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
}
