import passport from 'passport';
import type { Express } from 'express';
import { z } from 'zod';
import { storage } from './storage';

// Since passport-instagram doesn't have ES6 exports, we'll use a dynamic import
let InstagramStrategy: any;

export interface InstagramProfile {
  id: string;
  username: string;
  displayName: string;
  photos: Array<{ value: string }>;
  provider: string;
  _raw: string;
  _json: any;
}

export async function setupInstagramAuth(app: Express) {
  // Check for required environment variables
  const clientID = process.env.INSTAGRAM_CLIENT_ID;
  const clientSecret = process.env.INSTAGRAM_CLIENT_SECRET;
  const callbackURL = process.env.INSTAGRAM_CALLBACK_URL || 'http://localhost:5000/api/auth/instagram/callback';

  if (!clientID || !clientSecret) {
    console.warn('Instagram OAuth not configured - missing INSTAGRAM_CLIENT_ID or INSTAGRAM_CLIENT_SECRET');
    
    // Add fallback route when Instagram OAuth is not configured
    app.get('/api/auth/instagram', (req: any, res) => {
      const organizationId = req.query.organizationId;
      if (!organizationId) {
        return res.status(400).json({ error: 'Organization ID required' });
      }

      // Validate organizationId is a valid UUID
      const orgIdValidation = z.string().uuid().safeParse(organizationId);
      if (!orgIdValidation.success) {
        return res.status(400).json({ error: 'Invalid Organization ID format' });
      }
      
      // Redirect to Instagram management page with setup message
      res.redirect(`/instagram?setup=required&orgId=${orgIdValidation.data}`);
    });
    
    return;
  }

  // Dynamically import passport-instagram
  try {
    const passportInstagram = await import('passport-instagram');
    InstagramStrategy = passportInstagram.Strategy;
  } catch (error) {
    console.warn('passport-instagram not available:', error);
    return;
  }

  // Configure Instagram strategy
  passport.use(new InstagramStrategy({
    clientID,
    clientSecret,
    callbackURL,
    scope: ['user_profile', 'user_media'],
    passReqToCallback: true
  },
  async (req: any, accessToken: string, refreshToken: string, profile: InstagramProfile, done: any) => {
    try {
      // Get the organization ID from the session state
      const state = JSON.parse(req.query.state || '{}');
      const organizationId = state.organizationId;
      const userId = req.user?.claims?.sub;

      if (!organizationId || !userId) {
        return done(new Error('Invalid authentication state'));
      }

      // Check if user has access to this organization
      const userOrg = await storage.getUserOrganization(userId, organizationId);
      if (!userOrg) {
        return done(new Error('Access denied to organization'));
      }

      // Create or update Instagram account
      const existingAccounts = await storage.getInstagramAccountsByOrganization(organizationId);
      const existingAccount = existingAccounts.find(acc => acc.igUserId === profile.id);

      let instagramAccount;
      if (existingAccount) {
        // Update existing account
        instagramAccount = await storage.updateInstagramAccount(existingAccount.id, {
          accessToken,
          username: profile.username,
          isActive: true,
          tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // 60 days from now
        });
      } else {
        // Create new account
        instagramAccount = await storage.createInstagramAccount({
          organizationId,
          igUserId: profile.id,
          username: profile.username,
          accessToken,
          tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
          isActive: true
        });
      }

      return done(null, { instagramAccount, profile });
    } catch (error) {
      console.error('Instagram OAuth error:', error);
      return done(error);
    }
  }));

  // Instagram OAuth routes
  app.get('/api/auth/instagram', (req: any, res, next) => {
    // Store organization ID in state parameter
    const organizationId = req.query.organizationId;
    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID required' });
    }

    // Validate organizationId is a valid UUID
    const orgIdValidation = z.string().uuid().safeParse(organizationId);
    if (!orgIdValidation.success) {
      return res.status(400).json({ error: 'Invalid Organization ID format' });
    }

    const state = JSON.stringify({ organizationId: orgIdValidation.data });
    passport.authenticate('instagram', { 
      state,
      scope: ['user_profile', 'user_media']
    })(req, res, next);
  });

  app.get('/api/auth/instagram/callback',
    passport.authenticate('instagram', { session: false }),
    async (req: any, res) => {
      try {
        if (req.user?.instagramAccount) {
          // Redirect to success page with account info
          res.redirect(`/instagram-connected?success=true&username=${req.user.instagramAccount.username}`);
        } else {
          res.redirect('/instagram-connected?error=failed');
        }
      } catch (error) {
        console.error('Instagram callback error:', error);
        res.redirect('/instagram-connected?error=server_error');
      }
    }
  );

  // Disconnect Instagram account
  app.delete('/api/auth/instagram/:accountId', async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const { accountId } = req.params;

      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const account = await storage.getInstagramAccount(accountId);
      if (!account) {
        return res.status(404).json({ error: 'Account not found' });
      }

      // Check if user has access to this organization
      const userOrg = await storage.getUserOrganization(userId, account.organizationId);
      if (!userOrg) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Deactivate the account
      await storage.updateInstagramAccount(accountId, { isActive: false });

      res.json({ success: true });
    } catch (error) {
      console.error('Error disconnecting Instagram account:', error);
      res.status(500).json({ error: 'Failed to disconnect account' });
    }
  });
}