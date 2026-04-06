import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";

const router = Router();

router.get('/ai-reports/:orgId', isAuthenticated, async (req: any, res) => {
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

router.post('/ai-reports/:orgId/generate', isAuthenticated, async (req: any, res) => {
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

router.post('/content-strategy/generate', isAuthenticated, async (req: any, res) => {
  try {
    const openai = new (await import('openai')).default({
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
          content: systemPrompt
        },
        {
          role: "user",
          content: userPrompt
        }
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
        type: 'content_strategy',
        title: `Content Strategy - ${new Date().toLocaleDateString()}`,
        content: strategy,
        insights: [],
        recommendations: [],
        generatedBy: userId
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

Based on your business profile, this strategy focuses on establishing a strong social media presence that drives measurable results. Our primary objective is to ${formData.primaryGoal || 'increase brand awareness and drive qualified leads'} through strategic content that resonates with your target audience.

## TARGET AUDIENCE PERSONA

**Primary Customer Profile:**
${formData.idealCustomer || 'Our ideal customer is a decision-maker looking for solutions to their business challenges.'}

**Pain Points:** ${formData.painPoints || 'They struggle with finding reliable, effective solutions in a crowded marketplace.'}

**Motivations:** ${formData.motivations || 'They want to achieve success efficiently while minimizing risk and maximizing ROI.'}

**Online Behavior:** ${formData.onlineBehavior || 'They research extensively online, value expert opinions, and engage with educational content.'}

**Desired Brand Perception:** ${formData.brandPerceptions || 'Trustworthy, Expert, Results-driven'}

## BRAND VOICE & PERSONALITY GUIDE

**Brand Persona:** ${formData.brandPersona || 'A trusted advisor who combines expertise with approachability'}

**Tone of Voice:** ${formData.toneOfVoice || 'Professional, Helpful, Confident, Approachable'}

**Language Guidelines:** ${formData.language || 'Use clear, jargon-free language. Be helpful and educational. Include relevant emojis to add personality.'}

**Visual Identity:** ${formData.visualIdentity || 'Clean, professional, with consistent brand colors and modern aesthetics'}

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

**Primary Platform Focus:** ${formData.platformFocus || 'Instagram and LinkedIn'}

### Instagram Strategy:
- **Content Mix:** 60% educational carousels, 30% behind-the-scenes Stories/Reels, 10% promotional
- **Posting Frequency:** ${formData.postingFrequency?.includes('Instagram') ? formData.postingFrequency : '3-4 posts per week'}
- **Best Formats:** Carousels for education, Reels for engagement, Stories for authenticity

### LinkedIn Strategy:
- **Content Mix:** 70% thought leadership articles, 20% company updates, 10% promotional
- **Posting Frequency:** ${formData.postingFrequency?.includes('LinkedIn') ? formData.postingFrequency : '2-3 posts per week'}
- **Best Formats:** Long-form posts, document carousels, professional videos

## CONTENT MIX RATIO

**Recommended Mix:** ${formData.salesVsValue || '80% value-driven content, 20% promotional content'}

This ensures we provide substantial value while strategically promoting your offerings.

## KEY PERFORMANCE INDICATORS (KPIs)

**Primary Metrics to Track:**
- ${formData.successMetrics || 'Website clicks, lead generation, engagement rate, follower growth'}
- Conversion rate from social media traffic
- Brand mention sentiment
- Share of voice in your industry

**Success Benchmarks:**
- Achieve ${formData.primaryGoal || '15% increase in qualified leads'} within 6 months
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
${formData.budget || 'Recommended: $500-1000/month split between tools ($200), content creation ($300), and paid promotion ($300-500)'}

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
          type: 'content_strategy',
          title: `Demo Content Strategy - ${new Date().toLocaleDateString()}`,
          content: demoStrategy,
          insights: [],
          recommendations: [],
          generatedBy: userId
        });

        res.json({ strategy: demoStrategy, savedStrategyId: savedStrategy.id, isDemo: true });
      } else {
        res.json({ strategy: demoStrategy, isDemo: true });
      }
    } else {
      res.status(500).json({
        message: "Failed to generate content strategy. Please try again.",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  }
});

router.get('/content-strategies/:orgId', isAuthenticated, async (req: any, res) => {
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
    const contentStrategies = strategies.filter(report => report.type === 'content_strategy');

    res.json(contentStrategies);
  } catch (error) {
    console.error("Error fetching content strategies:", error);
    res.status(500).json({ message: "Failed to fetch content strategies" });
  }
});

router.put('/content-strategies/:strategyId', isAuthenticated, async (req: any, res) => {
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
    const userOrg = await storage.getUserOrganization(userId, strategy.organizationId);
    if (!userOrg || !['org_admin', 'manager', 'contributor'].includes(userOrg.role)) {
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
});

export default router;
