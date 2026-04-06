import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { insertPostSchema } from "@shared/schema";
import { InstagramApiService } from "../instagramApi";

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

    const posts = await storage.getPostsByOrganization(orgId);
    res.json(posts);
  } catch (error) {
    console.error("Error fetching posts:", error);
    res.status(500).json({ message: "Failed to fetch posts" });
  }
});

router.post('/:orgId', isAuthenticated, async (req: any, res) => {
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
      createdBy: userId,
      scheduledFor: req.body.scheduledFor ? new Date(req.body.scheduledFor) : null
    });

    const post = await storage.createPost(postData);

    // Real Instagram posting
    if (req.body.publishNow && req.body.instagramAccountId) {
      try {
        const instagramAccount = await storage.getInstagramAccount(req.body.instagramAccountId);
        if (instagramAccount && instagramAccount.isActive && instagramAccount.accessToken) {
          // Validate token before posting
          const isValidToken = await InstagramApiService.validateAccessToken(instagramAccount.accessToken);
          if (isValidToken && req.body.mediaAssets && req.body.mediaAssets.length > 0) {
            // Get the first media asset URL for posting
            const mediaAsset = await storage.getMediaAsset(req.body.mediaAssets[0]);
            if (mediaAsset) {
              // Post to Instagram
              setTimeout(async () => {
                try {
                  const igPostId = await InstagramApiService.postImage(
                    instagramAccount.accessToken!,
                    mediaAsset.url,
                    req.body.caption
                  );
                  await storage.updatePost(post.id, {
                    status: 'published',
                    publishedAt: new Date(),
                    igPostId
                  });
                } catch (error) {
                  console.error('Error posting to Instagram:', error);
                  await storage.updatePost(post.id, {
                    status: 'failed'
                  });
                }
              }, 1000);
            }
          } else {
            await storage.updatePost(post.id, { status: 'failed' });
          }
        } else {
          await storage.updatePost(post.id, { status: 'failed' });
        }
      } catch (error) {
        console.error('Error processing Instagram post:', error);
        await storage.updatePost(post.id, { status: 'failed' });
      }
    }

    res.json(post);
  } catch (error) {
    console.error("Error creating post:", error);
    res.status(500).json({ message: "Failed to create post" });
  }
});

router.put('/:postId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { postId } = req.params;

    // Get the post to check access
    const post = await storage.getPost(postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    // Check if user has access to the organization
    const userOrg = await storage.getUserOrganization(userId, post.organizationId);
    if (!userOrg || !['org_admin', 'manager', 'contributor'].includes(userOrg.role)) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Update the post with only the fields provided
    const updateData: any = {};
    if (req.body.title !== undefined) updateData.title = req.body.title;
    if (req.body.caption !== undefined) updateData.caption = req.body.caption;
    if (req.body.scheduledFor !== undefined) {
      updateData.scheduledFor = req.body.scheduledFor ? new Date(req.body.scheduledFor) : null;
    }
    if (req.body.platforms !== undefined) updateData.platforms = req.body.platforms;
    if (req.body.status !== undefined) updateData.status = req.body.status;

    updateData.updatedAt = new Date();

    const updatedPost = await storage.updatePost(postId, updateData);

    res.json(updatedPost);
  } catch (error) {
    console.error("Error updating post:", error);
    res.status(500).json({ message: "Failed to update post" });
  }
});

router.delete('/:postId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { postId } = req.params;

    // Get the post to check access
    const post = await storage.getPost(postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    // Check if user has access to the organization
    const userOrg = await storage.getUserOrganization(userId, post.organizationId);
    if (!userOrg || !['org_admin', 'manager', 'contributor'].includes(userOrg.role)) {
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

export default router;
