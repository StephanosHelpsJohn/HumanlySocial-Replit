import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./replitAuth";
import { setupInstagramAuth } from "./instagramAuth";
import { Server as SocketIOServer } from "socket.io";
import { storage } from "./storage";

// Import routers
import authRouter from "./routes/auth";
import adminRouter from "./routes/admin";
import organizationsRouter from "./routes/organizations";
import analyticsRouter from "./routes/analytics";
import creatorsRouter from "./routes/creators";
import chatsRouter from "./routes/chats";
import mediaRouter from "./routes/media";
import objectsRouter from "./routes/objects";
import postsRouter from "./routes/posts";
import instagramRouter from "./routes/instagram";
import aiRouter from "./routes/ai";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);
  
  // Instagram OAuth setup
  await setupInstagramAuth(app);

  // Mount routers
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/organizations', organizationsRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/creators', creatorsRouter);
  app.use('/api/chats', chatsRouter);
  app.use('/api/media', mediaRouter);
  app.use('/objects', objectsRouter);
  // Special upload route since it wasn't prefixed with /api/media
  app.use('/api/objects', objectsRouter);
  app.use('/api/posts', postsRouter);
  app.use('/api/instagram-accounts', instagramRouter);
  app.use('/api', aiRouter);

  const httpServer = createServer(app);

  // Setup WebSocket for real-time messaging
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_chat', (chatId) => {
      socket.join(chatId);
    });

    socket.on('leave_chat', (chatId) => {
      socket.leave(chatId);
    });

    socket.on('send_message', async (data) => {
      try {
        const message = await storage.createMessage(data);
        io.to(data.chatId).emit('new_message', message);
      } catch (error) {
        console.error('Error sending message:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  return httpServer;
}
