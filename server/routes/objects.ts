import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { ObjectStorageService, ObjectNotFoundError } from "../objectStorage";
import { ObjectPermission } from "../objectAcl";

const router = Router();

// Object storage routes for protected files
router.get("/*", isAuthenticated, async (req: any, res) => {
  const userId = req.user?.claims?.sub;
  const objectStorageService = new ObjectStorageService();
  try {
    // req.path includes the leading slash, so it works directly with getObjectEntityFile
    const objectFile = await objectStorageService.getObjectEntityFile(req.path);
    const canAccess = await objectStorageService.canAccessObjectEntity({
      objectFile,
      userId: userId,
      requestedPermission: ObjectPermission.READ,
    });
    if (!canAccess) {
      return res.sendStatus(401);
    }
    objectStorageService.downloadObject(objectFile, res);
  } catch (error) {
    console.error("Error checking object access:", error);
    if (error instanceof ObjectNotFoundError) {
      return res.sendStatus(404);
    }
    return res.sendStatus(500);
  }
});

// We need to handle the /upload path on the API level.
// We will mount this specific API under /api/objects in routes.ts
router.post("/upload", isAuthenticated, async (req, res) => {
  const objectStorageService = new ObjectStorageService();
  const uploadURL = await objectStorageService.getObjectEntityUploadURL();
  res.json({ uploadURL });
});

export default router;
