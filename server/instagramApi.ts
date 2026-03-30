import axios from 'axios';
import { storage } from './storage';

export interface InstagramMediaItem {
  id: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url: string;
  thumbnail_url?: string;
  caption?: string;
  permalink: string;
  timestamp: string;
  like_count?: number;
  comments_count?: number;
}

export interface InstagramUserInfo {
  id: string;
  username: string;
  account_type: string;
  media_count: number;
  followers_count?: number;
  follows_count?: number;
}

export interface InstagramInsights {
  impressions?: number;
  reach?: number;
  engagement?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  profile_visits?: number;
  website_clicks?: number;
  story_views?: number;
  story_completion_rate?: number;
  reel_plays?: number;
  reel_watch_time?: number;
  hashtag_impressions?: number;
  explore_impressions?: number;
  follower_growth_rate?: number;
  conversion_rate?: number;
}

export interface InstagramAccountInsights {
  account_insights?: {
    impressions?: number;
    reach?: number;
    profile_visits?: number;
    website_clicks?: number;
    email_contacts?: number;
    phone_call_clicks?: number;
    text_message_clicks?: number;
    get_directions_clicks?: number;
    follower_count?: number;
    following_count?: number;
  };
  story_insights?: {
    story_views?: number;
    story_completion_rate?: number;
    story_exits?: number;
  };
}

export class InstagramApiService {
  private static readonly BASE_URL = 'https://graph.instagram.com';
  
  /**
   * Get user profile details
   */
  static async getUserProfile(accessToken: string): Promise<{
    name: string;
    profilePictureUrl: string;
    followersCount: number;
    followsCount: number;
  }> {
    try {
      const response = await axios.get(`${this.BASE_URL}/me`, {
        params: {
          fields: 'name,profile_picture_url,followers_count,follows_count',
          access_token: accessToken
        }
      });

      const data = response.data;
      return {
        name: data.name,
        profilePictureUrl: data.profile_picture_url,
        followersCount: data.followers_count,
        followsCount: data.follows_count
      };
    } catch (error) {
      console.error('Error fetching Instagram profile:', error);
      throw error;
    }
  }

  /**
   * Get user information for an Instagram account
   */
  static async getUserInfo(accessToken: string): Promise<InstagramUserInfo> {
    try {
      const response = await axios.get(`${this.BASE_URL}/me`, {
        params: {
          fields: 'id,username,account_type,media_count,followers_count,follows_count',
          access_token: accessToken
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('Error fetching Instagram user info:', error);
      throw new Error('Failed to fetch Instagram user information');
    }
  }

  /**
   * Get comprehensive account insights for Instagram Business/Creator accounts
   */
  static async getAccountInsights(accessToken: string, period: 'day' | 'week' | 'days_28' = 'week'): Promise<InstagramAccountInsights> {
    try {
      // First check if this is a business/creator account
      const userInfo = await this.getUserInfo(accessToken);
      if (userInfo.account_type === 'PERSONAL') {
        console.warn('Account insights not available for personal accounts');
        return {};
      }

      const response = await axios.get(`${this.BASE_URL}/me/insights`, {
        params: {
          metric: 'impressions,reach,profile_visits,website_clicks,email_contacts,phone_call_clicks,text_message_clicks,get_directions_clicks,follower_count,online_followers',
          period: period,
          access_token: accessToken
        }
      });
      
      const accountInsights: any = {};
      response.data.data?.forEach((item: any) => {
        accountInsights[item.name] = item.values?.[0]?.value || 0;
      });

      // Get stories insights if available
      let storyInsights = {};
      try {
        const storiesResponse = await axios.get(`${this.BASE_URL}/me/stories`, {
          params: {
            fields: 'id,impressions,reach,exits,replies,story_saves',
            access_token: accessToken
          }
        });

        if (storiesResponse.data.data && storiesResponse.data.data.length > 0) {
          const totalViews = storiesResponse.data.data.reduce((sum: number, story: any) => sum + (story.impressions || 0), 0);
          const totalExits = storiesResponse.data.data.reduce((sum: number, story: any) => sum + (story.exits || 0), 0);
          const completionRate = totalViews > 0 ? ((totalViews - totalExits) / totalViews) * 100 : 0;

          storyInsights = {
            story_views: totalViews,
            story_completion_rate: completionRate,
            story_exits: totalExits
          };
        }
      } catch (storyError) {
        console.warn('Story insights not available:', storyError);
      }

      return {
        account_insights: accountInsights,
        story_insights: storyInsights
      };
    } catch (error) {
      console.error('Error fetching account insights:', error);
      return {};
    }
  }

  /**
   * Get user's media posts
   */
  static async getUserMedia(accessToken: string, limit: number = 25): Promise<InstagramMediaItem[]> {
    try {
      const response = await axios.get(`${this.BASE_URL}/me/media`, {
        params: {
          fields: 'id,media_type,media_url,thumbnail_url,caption,permalink,timestamp,like_count,comments_count',
          limit,
          access_token: accessToken
        }
      });
      
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching Instagram media:', error);
      throw new Error('Failed to fetch Instagram media');
    }
  }

  /**
   * Get comprehensive insights for a specific media item
   */
  static async getMediaInsights(mediaId: string, accessToken: string, mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' = 'IMAGE'): Promise<InstagramInsights> {
    try {
      let metrics = 'impressions,reach,engagement,likes,comments,shares,saves';
      
      // Add video-specific metrics for reels/videos
      if (mediaType === 'VIDEO') {
        metrics += ',plays,video_views,total_interactions';
      }

      const response = await axios.get(`${this.BASE_URL}/${mediaId}/insights`, {
        params: {
          metric: metrics,
          access_token: accessToken
        }
      });
      
      const insights: InstagramInsights = {};
      response.data.data?.forEach((item: any) => {
        if (item.name === 'plays') {
          insights.reel_plays = item.values[0]?.value || 0;
        } else if (item.name === 'video_views') {
          insights.reel_watch_time = item.values[0]?.value || 0;
        } else {
          insights[item.name as keyof InstagramInsights] = item.values[0]?.value || 0;
        }
      });
      
      return insights;
    } catch (error) {
      console.error('Error fetching media insights:', error);
      return {};
    }
  }

  /**
   * Calculate comprehensive analytics metrics
   */
  static async getComprehensiveAnalytics(accessToken: string): Promise<any> {
    try {
      const userInfo = await this.getUserInfo(accessToken);
      const accountInsights = await this.getAccountInsights(accessToken);
      const media = await this.getUserMedia(accessToken, 50);

      // Calculate aggregated metrics from recent media
      let totalImpressions = 0;
      let totalReach = 0;
      let totalEngagement = 0;
      let totalLikes = 0;
      let totalComments = 0;
      let totalSaves = 0;
      let totalShares = 0;
      let reelPlays = 0;
      let videoWatchTime = 0;

      for (const mediaItem of media) {
        try {
          const insights = await this.getMediaInsights(mediaItem.id, accessToken, mediaItem.media_type);
          totalImpressions += insights.impressions || 0;
          totalReach += insights.reach || 0;
          totalEngagement += insights.engagement || 0;
          totalLikes += insights.likes || mediaItem.like_count || 0;
          totalComments += insights.comments || mediaItem.comments_count || 0;
          totalSaves += insights.saves || 0;
          totalShares += insights.shares || 0;

          if (mediaItem.media_type === 'VIDEO') {
            reelPlays += insights.reel_plays || 0;
            videoWatchTime += insights.reel_watch_time || 0;
          }
        } catch (insightError) {
          console.warn(`Could not fetch insights for media ${mediaItem.id}`);
        }
      }

      // Calculate rates
      const followersCount = userInfo.followers_count || 0;
      const engagementRate = followersCount > 0 ? (totalEngagement / followersCount) * 100 : 0;
      const followerGrowthRate = 0; // This would need historical data to calculate

      return {
        // Basic metrics
        followers: followersCount,
        following: userInfo.follows_count || 0,
        posts: userInfo.media_count || 0,
        
        // Engagement metrics
        totalImpressions,
        totalReach,
        totalEngagement,
        engagementRate: Number(engagementRate.toFixed(2)),
        
        // Profile metrics
        profileVisits: accountInsights.account_insights?.profile_visits || 0,
        websiteClicks: accountInsights.account_insights?.website_clicks || 0,
        
        // Story metrics
        storyViews: accountInsights.story_insights?.story_views || 0,
        storyCompletionRate: accountInsights.story_insights?.story_completion_rate || 0,
        
        // Video metrics
        reelPlays,
        videoWatchTime,
        
        // Growth metrics
        followerGrowthRate,
        
        // Calculated metrics
        averageImpressions: media.length > 0 ? totalImpressions / media.length : 0,
        averageEngagement: media.length > 0 ? totalEngagement / media.length : 0,
        
        // Additional insights
        topPerformingPosts: media
          .filter(m => m.like_count || m.comments_count)
          .sort((a, b) => ((b.like_count || 0) + (b.comments_count || 0)) - ((a.like_count || 0) + (a.comments_count || 0)))
          .slice(0, 5),
          
        lastSyncTime: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error calculating comprehensive analytics:', error);
      throw error;
    }
  }

  /**
   * Create a media container for posting
   */
  static async createMediaContainer(
    accessToken: string, 
    imageUrl: string, 
    caption?: string
  ): Promise<string> {
    try {
      const response = await axios.post(`${this.BASE_URL}/me/media`, {
        image_url: imageUrl,
        caption: caption || '',
        access_token: accessToken
      });
      
      return response.data.id;
    } catch (error) {
      console.error('Error creating media container:', error);
      throw new Error('Failed to create media container');
    }
  }

  /**
   * Publish a media container
   */
  static async publishMedia(accessToken: string, creationId: string): Promise<string> {
    try {
      const response = await axios.post(`${this.BASE_URL}/me/media_publish`, {
        creation_id: creationId,
        access_token: accessToken
      });
      
      return response.data.id;
    } catch (error) {
      console.error('Error publishing media:', error);
      throw new Error('Failed to publish media');
    }
  }

  /**
   * Post an image to Instagram
   */
  static async postImage(
    accessToken: string, 
    imageUrl: string, 
    caption?: string
  ): Promise<string> {
    try {
      // Step 1: Create media container
      const creationId = await this.createMediaContainer(accessToken, imageUrl, caption);
      
      // Step 2: Publish the media
      const mediaId = await this.publishMedia(accessToken, creationId);
      
      return mediaId;
    } catch (error) {
      console.error('Error posting to Instagram:', error);
      throw new Error('Failed to post to Instagram');
    }
  }

  /**
   * Refresh access token (for long-lived tokens)
   */
  static async refreshAccessToken(accessToken: string): Promise<{ access_token: string; expires_in: number }> {
    try {
      const response = await axios.get(`${this.BASE_URL}/refresh_access_token`, {
        params: {
          grant_type: 'ig_refresh_token',
          access_token: accessToken
        }
      });
      
      return {
        access_token: response.data.access_token,
        expires_in: response.data.expires_in
      };
    } catch (error) {
      console.error('Error refreshing access token:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  /**
   * Validate access token
   */
  static async validateAccessToken(accessToken: string): Promise<boolean> {
    try {
      await this.getUserInfo(accessToken);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get Instagram account insights for the organization
   */
  static async syncAccountData(organizationId: string): Promise<void> {
    try {
      const accounts = await storage.getInstagramAccountsByOrganization(organizationId);
      
      for (const account of accounts) {
        if (!account.isActive || !account.accessToken) continue;
        
        try {
          // Validate token first
          const isValid = await this.validateAccessToken(account.accessToken);
          if (!isValid) {
            await storage.updateInstagramAccount(account.id, { isActive: false });
            continue;
          }

          // Get comprehensive analytics
          const analytics = await this.getComprehensiveAnalytics(account.accessToken);
          
          // Update account info
          await storage.updateInstagramAccount(account.id, {
            username: analytics.username || account.username
          });
          
          // Create comprehensive analytics metrics
          await storage.createAnalyticsMetric({
            organizationId,
            instagramAccountId: account.id,
            date: new Date(),
            followers: analytics.followers,
            following: analytics.following,
            posts: analytics.posts,
            impressions: analytics.totalImpressions,
            reach: analytics.totalReach,
            engagement: analytics.totalEngagement,
            engagementRate: analytics.engagementRate.toString(),
            metadata: {
              profileVisits: analytics.profileVisits,
              websiteClicks: analytics.websiteClicks,
              storyViews: analytics.storyViews,
              storyCompletionRate: analytics.storyCompletionRate,
              reelPlays: analytics.reelPlays,
              videoWatchTime: analytics.videoWatchTime,
              followerGrowthRate: analytics.followerGrowthRate,
              averageImpressions: analytics.averageImpressions,
              averageEngagement: analytics.averageEngagement,
              topPerformingPosts: analytics.topPerformingPosts,
              lastSyncTime: analytics.lastSyncTime
            }
          });
          
        } catch (error) {
          console.error(`Error syncing account ${account.username}:`, error);
          // Continue with other accounts
        }
      }
    } catch (error) {
      console.error('Error syncing Instagram accounts:', error);
      throw error;
    }
  }
}