import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { seedDummyData } from "../seedData";

const router = Router();

// Note: In original routes.ts there were two identical /api/admin/seed-data definitions,
// but the second one had environment check for production. Let's keep the second one.
router.post('/seed-data', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;

    // Only allow seeding for development/testing
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ message: "Seeding not allowed in production" });
    }

    console.log(`User ${userId} is seeding dummy data...`);
    const result = await seedDummyData();

    if (result.success) {
      res.json({
        message: "Dummy data seeded successfully!",
        organizationId: result.organizationId,
        data: result
      });
    } else {
      res.status(500).json({
        message: "Failed to seed dummy data",
        error: result.error
      });
    }
  } catch (error) {
    console.error("Error in seeding endpoint:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
