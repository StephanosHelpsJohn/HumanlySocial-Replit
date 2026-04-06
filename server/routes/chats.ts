import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { insertMessageSchema } from "@shared/schema";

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

    const chats = await storage.getUserChats(userId, orgId);
    res.json(chats);
  } catch (error) {
    console.error("Error fetching chats:", error);
    res.status(500).json({ message: "Failed to fetch chats" });
  }
});

router.get('/:chatId/messages', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { chatId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Check if user has access to this chat
    const members = await storage.getChatMembers(chatId);
    const hasAccess = members.some(member => member.userId === userId);

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }

    const messages = await storage.getMessages(chatId, parseInt(limit as string), parseInt(offset as string));
    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ message: "Failed to fetch messages" });
  }
});

router.post('/:chatId/messages', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const { chatId } = req.params;

    // Check if user has access to this chat
    const members = await storage.getChatMembers(chatId);
    const hasAccess = members.some(member => member.userId === userId);

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }

    const messageData = insertMessageSchema.parse({
      ...req.body,
      chatId,
      senderId: userId
    });

    const message = await storage.createMessage(messageData);
    res.json(message);
  } catch (error) {
    console.error("Error creating message:", error);
    res.status(500).json({ message: "Failed to create message" });
  }
});

export default router;
