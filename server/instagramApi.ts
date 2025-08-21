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
}

export class InstagramApiService {
  private static readonly BASE_URL = 'https://graph.instagram.com';
  
  /**
   * Get user information for an Instagram account
   */
  static async getUserInfo(accessToken: string): Promise<InstagramUserInfo> {
    try {
      const response = await axios.get(`${this.BASE_URL}/me`, {
        params: {
          fields: 'id,username,account_type,media_count',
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
   * Get insights for a specific media item
   */
  static async getMediaInsights(mediaId: string, accessToken: string): Promise<InstagramInsights> {
    try {
      const response = await axios.get(`${this.BASE_URL}/${mediaId}/insights`, {
        params: {
          metric: 'impressions,reach,engagement,likes,comments,shares,saves',
          access_token: accessToken
        }
      });
      
      const insights: InstagramInsights = {};
      response.data.data?.forEach((item: any) => {
        insights[item.name as keyof InstagramInsights] = item.values[0]?.value || 0;
      });
      
      return insights;
    } catch (error) {
      console.error('Error fetching media insights:', error);
      // Return empty insights if not available (some metrics require business accounts)
      return {};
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

          // Get user info and media
          const userInfo = await this.getUserInfo(account.accessToken);
          const media = await this.getUserMedia(account.accessToken, 10);
          
          // Update account info
          await storage.updateInstagramAccount(account.id, {
            username: userInfo.username
          });
          
          // Create analytics metrics
          await storage.createAnalyticsMetric({
            organizationId,
            instagramAccountId: account.id,
            date: new Date(),
            followers: userInfo.followers_count || 0,
            following: userInfo.follows_count || 0,
            posts: userInfo.media_count || 0,
            metadata: { userInfo, recentMedia: media }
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