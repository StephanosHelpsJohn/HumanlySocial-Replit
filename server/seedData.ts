import { storage } from "./storage";

export async function seedDummyData() {
  try {
    console.log("🌱 Starting to seed dummy data...");

    // Create a demo organization
    const org = await storage.createOrganization({
      name: "EcoStyle Brands",
      slug: "ecostyle",
      domain: "ecostyle.com",
      logo: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&h=200&fit=crop&crop=center",
      settings: {
        timezone: "America/New_York",
        currency: "USD",
        branding: {
          primaryColor: "#22c55e",
          secondaryColor: "#16a34a",
        },
      },
    });

    console.log("✅ Created organization:", org.name);

    // Get the current user (assuming they just logged in)
    const users = await storage.getAllUsers();
    const currentUser = users[users.length - 1]; // Get the most recent user (likely the one who just logged in)

    if (currentUser) {
      // Add user to organization as admin
      await storage.createUserOrganization({
        userId: currentUser.id,
        organizationId: org.id,
        role: "org_admin",
      });

      console.log("✅ Added user to organization as admin");
    }

    // Create creators
    const creators = [
      {
        organizationId: org.id,
        name: "Maya Chen",
        email: "maya.chen@email.com",
        bio: "Sustainable fashion influencer with 45K followers. Passionate about eco-friendly lifestyle and ethical brands.",
        instagramHandle: "@mayasustainablestyle",
        followerCount: 45000,
        engagementRate: 4.2,
        location: "Los Angeles, CA",
        skills: ["Fashion", "Lifestyle", "Sustainability"],
        rates: { post: 500, story: 200, reel: 800 },
        portfolioUrls: ["https://instagram.com/mayasustainablestyle"],
        status: "approved" as const,
        tags: ["micro-influencer", "fashion", "sustainability"],
        availability: true,
      },
      {
        organizationId: org.id,
        name: "Alex Rivera",
        email: "alex.rivera@email.com",
        bio: "Fitness enthusiast and wellness coach. Specializing in sustainable fitness gear and healthy living content.",
        instagramHandle: "@alexfiteco",
        followerCount: 32000,
        engagementRate: 5.1,
        location: "Austin, TX",
        skills: ["Fitness", "Wellness", "Product Reviews"],
        rates: { post: 400, story: 150, reel: 600 },
        portfolioUrls: ["https://instagram.com/alexfiteco"],
        status: "approved" as const,
        tags: ["fitness", "wellness", "eco-friendly"],
        availability: true,
      },
      {
        organizationId: org.id,
        name: "Sophie Green",
        email: "sophie.green@email.com",
        bio: "Home & garden content creator focusing on sustainable living and zero-waste lifestyle tips.",
        instagramHandle: "@sophiesgreenspace",
        followerCount: 28500,
        engagementRate: 3.8,
        location: "Portland, OR",
        skills: ["Home Decor", "Gardening", "Zero Waste"],
        rates: { post: 350, story: 120, reel: 500 },
        portfolioUrls: ["https://instagram.com/sophiesgreenspace"],
        status: "pending" as const,
        tags: ["home", "garden", "zero-waste"],
        availability: false,
      },
    ];

    await Promise.all(
      creators.map((creatorData) => storage.createCreator(creatorData)),
    );

    console.log("✅ Created creators");

    // Create analytics metrics for the past 30 days
    const today = new Date();
    const analyticsPromises = [];
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const baseFollowers = 24000;
      const variation = Math.floor(Math.random() * 200) - 100;

      analyticsPromises.push(
        storage.createAnalyticsMetric({
          organizationId: org.id,
          date,
          followers: baseFollowers + variation + i * 10,
          following: 1200 + Math.floor(Math.random() * 50),
          posts: 120 + Math.floor(i / 5),
          impressions: 45000 + Math.floor(Math.random() * 15000),
          reach: 35000 + Math.floor(Math.random() * 10000),
          engagement: 1800 + Math.floor(Math.random() * 500),
          engagementRate: (3.5 + Math.random() * 1.5).toFixed(2),
          metadata: {
            topHashtags: ["#sustainability", "#ecofriendly", "#fashion"],
            bestPostTime: "3:00 PM",
            audienceGrowth: Math.random() > 0.5 ? "positive" : "stable",
          },
        }),
      );
    }
    await Promise.all(analyticsPromises);

    console.log("✅ Created analytics metrics");

    // Create some Instagram posts
    const posts = [
      {
        organizationId: org.id,
        createdBy: currentUser?.id || "system",
        caption:
          "🌱 Excited to announce our new sustainable clothing line! Made from 100% organic cotton and recycled materials. #SustainableFashion #EcoFriendly #OrganicCotton",
        mediaUrls: [
          "https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&h=600&fit=crop",
        ],
        hashtags: [
          "#SustainableFashion",
          "#EcoFriendly",
          "#OrganicCotton",
          "#EthicalFashion",
        ],
        scheduledFor: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        status: "scheduled",
        metadata: {
          targetAudience: "eco-conscious millennials",
          campaignType: "product_launch",
        },
      },
      {
        organizationId: org.id,
        createdBy: currentUser?.id || "system",
        caption:
          "Behind the scenes at our eco-friendly production facility ♻️ Every step of our process is designed to minimize environmental impact.",
        mediaUrls: [
          "https://images.unsplash.com/photo-1558618644-fbd87c7653f5?w=600&h=600&fit=crop",
        ],
        hashtags: [
          "#BehindTheScenes",
          "#SustainableProduction",
          "#EcoManufacturing",
        ],
        publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        status: "published",
        igPostId: "mock_ig_123456",
        metadata: {
          likes: 1247,
          comments: 89,
          shares: 34,
        },
      },
      {
        organizationId: org.id,
        createdBy: currentUser?.id || "system",
        caption:
          "Customer spotlight! 🌟 @customer_jane loving her new sustainable wardrobe. Thank you for choosing eco-friendly fashion!",
        mediaUrls: [
          "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&h=600&fit=crop",
        ],
        hashtags: ["#CustomerSpotlight", "#SustainableStyle", "#EcoFashion"],
        publishedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        status: "published",
        igPostId: "mock_ig_789012",
        metadata: {
          likes: 892,
          comments: 67,
          shares: 23,
        },
      },
    ];

    await Promise.all(posts.map((postData) => storage.createPost(postData)));

    console.log("✅ Created Instagram posts");

    // Create AI reports
    const reports = [
      {
        organizationId: org.id,
        type: "weekly_analysis",
        title: "Weekly Performance Analysis",
        content:
          "This week showed strong performance across all key metrics. Your sustainable fashion content resonated particularly well with your target audience.",
        insights: [
          "Engagement rate increased by 18% compared to last week",
          "Sustainability-focused posts received 35% more likes",
          "Best posting time: Tuesday at 3:00 PM",
          "Hashtag #SustainableFashion drove 40% of post reach",
        ],
        recommendations: [
          "Continue focusing on behind-the-scenes content",
          "Increase use of video content (Reels) for better engagement",
          "Consider collaborating with micro-influencers in the sustainability space",
          "Schedule more posts during peak engagement hours (2-4 PM)",
        ],
        generatedBy: currentUser?.id || "ai-system",
      },
      {
        organizationId: org.id,
        type: "content_strategy",
        title: "Content Strategy Recommendations",
        content:
          "Based on your audience analysis and performance data, here are strategic recommendations for your content calendar.",
        insights: [
          "Your audience is most active on weekdays",
          "Educational content about sustainability performs 25% better",
          "User-generated content drives 60% more engagement",
          "Stories with polls increase follower interaction by 40%",
        ],
        recommendations: [
          "Develop a weekly series about sustainable living tips",
          "Launch a user-generated content campaign",
          "Create educational carousel posts about eco-friendly materials",
          "Implement more interactive story features",
        ],
        generatedBy: currentUser?.id || "ai-system",
      },
    ];

    await Promise.all(
      reports.map((reportData) => storage.createAIReport(reportData)),
    );

    console.log("✅ Created AI reports");

    // Create media assets
    const mediaAssets = [
      {
        organizationId: org.id,
        uploadedBy: currentUser?.id || "system",
        filename: "sustainable-collection-hero.jpg",
        originalName: "Sustainable Collection Hero Image.jpg",
        mimeType: "image/jpeg",
        size: 2456789,
        url: "/objects/uploads/media-1",
        tags: ["hero", "collection", "sustainable", "banner"],
        metadata: {
          width: 1920,
          height: 1080,
          description: "Hero image for sustainable fashion collection",
          photographer: "EcoStyle Creative Team",
        },
      },
      {
        organizationId: org.id,
        uploadedBy: currentUser?.id || "system",
        filename: "behind-scenes-video.mp4",
        originalName: "Behind the Scenes Production.mp4",
        mimeType: "video/mp4",
        size: 15678912,
        url: "/objects/uploads/media-2",
        tags: ["video", "behind-scenes", "production", "content"],
        metadata: {
          duration: 45,
          width: 1080,
          height: 1920,
          description:
            "Behind the scenes at our sustainable production facility",
        },
      },
      {
        organizationId: org.id,
        uploadedBy: currentUser?.id || "system",
        filename: "brand-logo-transparent.png",
        originalName: "EcoStyle Brand Logo Transparent.png",
        mimeType: "image/png",
        size: 89456,
        url: "/objects/uploads/media-3",
        tags: ["logo", "brand", "transparent", "asset"],
        metadata: {
          width: 512,
          height: 512,
          description: "EcoStyle brand logo with transparent background",
          usage: "branding",
        },
      },
    ];

    await Promise.all(
      mediaAssets.map((mediaData) => storage.createMediaAsset(mediaData)),
    );

    console.log("✅ Created media assets");

    console.log("🎉 Dummy data seeding completed successfully!");
    return { success: true, organizationId: org.id };
  } catch (error) {
    console.error("❌ Error seeding dummy data:", error);
    return { success: false, error };
  }
}
