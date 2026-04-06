import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { insertCreatorSchema } from "@shared/schema";

const router = Router();

router.get('/:orgId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { orgId } = req.params;
    const { location, skills, minRate, maxRate } = req.query;

    // Check access
    const userOrg = await storage.getUserOrganization(userId, orgId);
    if (!userOrg) {
      return res.status(403).json({ message: "Access denied" });
    }

    const filters: any = {};
    if (location) filters.location = location as string;
    if (skills) filters.skills = (skills as string).split(',');
    if (minRate) filters.minRate = parseFloat(minRate as string);
    if (maxRate) filters.maxRate = parseFloat(maxRate as string);

    const creators = await storage.searchCreators(orgId, filters);
    res.json(creators);
  } catch (error) {
    console.error("Error fetching creators:", error);
    res.status(500).json({ message: "Failed to fetch creators" });
  }
});

router.post('/:orgId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { orgId } = req.params;

    // Check access
    const userOrg = await storage.getUserOrganization(userId, orgId);
    if (!userOrg) {
      return res.status(403).json({ message: "Access denied" });
    }

    const creatorData = insertCreatorSchema.parse({ ...req.body, organizationId: orgId });
    const creator = await storage.createCreator(creatorData);
    res.json(creator);
  } catch (error) {
    console.error("Error creating creator:", error);
    res.status(500).json({ message: "Failed to create creator" });
  }
});

export default router;
