import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { InstagramApiService } from "../instagramApi";
import { ObjectStorageService } from "../objectStorage";
import multer from "multer";
import sharp from "sharp";

const router = Router();

// File upload middleware
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

router.get('/:orgId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { orgId } = req.params;

    // Check access
    const userOrg = await storage.getUserOrganization(userId, orgId);
    if (!userOrg) {
      return res.status(403).json({ message: "Access denied" });
    }

    const accounts = await storage.getInstagramAccountsByOrganization(orgId);
    // Don't send access tokens to frontend
    const sanitizedAccounts = accounts.map(account => ({
      ...account,
      accessToken: account.accessToken ? '***' : undefined
    }));

    res.json(sanitizedAccounts);
  } catch (error) {
    console.error("Error fetching Instagram accounts:", error);
    res.status(500).json({ message: "Failed to fetch Instagram accounts" });
  }
});

router.post('/:orgId/sync', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { orgId } = req.params;

    // Check access
    const userOrg = await storage.getUserOrganization(userId, orgId);
    if (!userOrg || !['org_admin', 'manager'].includes(userOrg.role)) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Sync Instagram account data
    await InstagramApiService.syncAccountData(orgId);

    res.json({ message: "Instagram accounts synced successfully" });
  } catch (error) {
    console.error("Error syncing Instagram accounts:", error);
    res.status(500).json({ message: "Failed to sync Instagram accounts" });
  }
});

router.post('/:accountId/refresh-token', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { accountId } = req.params;

    const account = await storage.getInstagramAccount(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    // Check access
    const userOrg = await storage.getUserOrganization(userId, account.organizationId);
    if (!userOrg || !['org_admin', 'manager'].includes(userOrg.role)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!account.accessToken) {
      return res.status(400).json({ message: "No access token available" });
    }

    // Refresh the access token
    const refreshResult = await InstagramApiService.refreshAccessToken(account.accessToken);

    // Update account with new token
    await storage.updateInstagramAccount(accountId, {
      accessToken: refreshResult.access_token,
      tokenExpiresAt: new Date(Date.now() + refreshResult.expires_in * 1000)
    });

    res.json({ message: "Token refreshed successfully" });
  } catch (error) {
    console.error("Error refreshing Instagram token:", error);
    res.status(500).json({ message: "Failed to refresh token" });
  }
});

router.post('/:accountId/post', isAuthenticated, upload.single('image'), async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { accountId } = req.params;
    const { caption } = req.body;

    const account = await storage.getInstagramAccount(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    // Check access
    const userOrg = await storage.getUserOrganization(userId, account.organizationId);
    if (!userOrg || !['org_admin', 'manager', 'contributor'].includes(userOrg.role)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!account.accessToken || !account.isActive) {
      return res.status(400).json({ message: "Instagram account not properly connected" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Image file required" });
    }

    // Process and upload image
    const objectStorageService = new ObjectStorageService();

    // Optimize image for Instagram
    const optimizedBuffer = await sharp(req.file.buffer)
      .resize(1080, 1080, { fit: 'cover' })
      .jpeg({ quality: 85 })
      .toBuffer();

    // Upload to object storage
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const uploadResponse = await fetch(uploadURL, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body: optimizedBuffer
    });

    if (!uploadResponse.ok) {
      throw new Error('Failed to upload image');
    }

    const imageUrl = uploadResponse.url.split('?')[0]; // Remove query params

    // Post to Instagram
    const igPostId = await InstagramApiService.postImage(
      account.accessToken,
      imageUrl,
      caption
    );

    // Create post record
    const postData = {
      organizationId: account.organizationId,
      instagramAccountId: account.id,
      caption,
      mediaAssets: [imageUrl],
      status: 'published',
      publishedAt: new Date(),
      igPostId,
      createdBy: userId
    };

    const post = await storage.createPost(postData);

    res.json({
      message: "Posted to Instagram successfully",
      post,
      igPostId
    });
  } catch (error) {
    console.error("Error posting to Instagram:", error);
    res.status(500).json({ message: "Failed to post to Instagram" });
  }
});

export default router;
