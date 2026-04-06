import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";

const router = Router();

router.get('/user', isAuthenticated, async (req: any, res) => {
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

export default router;
