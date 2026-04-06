import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";

const router = Router();

router.get('/:id', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { id } = req.params;

    // Check if user has access to this organization
    const userOrg = await storage.getUserOrganization(userId, id);
    if (!userOrg) {
      return res.status(403).json({ message: "Access denied" });
    }

    const organization = await storage.getOrganization(id);
    if (!organization) {
      return res.status(404).json({ message: "Organization not found" });
    }

    res.json(organization);
  } catch (error) {
    console.error("Error fetching organization:", error);
    res.status(500).json({ message: "Failed to fetch organization" });
  }
});

export default router;
