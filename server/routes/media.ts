import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { insertMediaAssetSchema } from "@shared/schema";
import { ObjectStorageService, ObjectNotFoundError } from "../objectStorage";
import { ObjectPermission } from "../objectAcl";

const router = Router();

router.get('/:orgId', isAuthenticated, async (req: any, res) => {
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
router.get('/asset/:mediaId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { mediaId } = req.params;

    // Get the media asset first
    const mediaAsset = await storage.getMediaAsset(mediaId);
    if (!mediaAsset) {
      return res.status(404).json({ message: "Media asset not found" });
    }

    // Check if user has access to the organization
    const userOrg = await storage.getUserOrganization(userId, mediaAsset.organizationId);
    if (!userOrg) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json(mediaAsset);
  } catch (error) {
    console.error("Error fetching media asset:", error);
    res.status(500).json({ message: "Failed to fetch media asset" });
  }
});

router.put("/", isAuthenticated, async (req: any, res) => {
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

router.delete('/:mediaId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { mediaId } = req.params;

    // Get the media asset to check permissions
    const mediaAsset = await storage.getMediaAsset(mediaId);
    if (!mediaAsset) {
      return res.status(404).json({ message: "Media not found" });
    }

    // Check if user has access to the organization
    const userOrg = await storage.getUserOrganization(userId, mediaAsset.organizationId);
    if (!userOrg || !['org_admin', 'manager', 'contributor'].includes(userOrg.role)) {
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

export default router;
