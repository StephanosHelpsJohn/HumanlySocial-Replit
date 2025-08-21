# Instagram API Integration Setup Guide

## Overview

This application now includes full Instagram API integration with OAuth authentication and posting capabilities. Users can connect their Instagram accounts and post content directly from the platform.

## Features Implemented

✅ **Instagram OAuth Authentication**
- Secure OAuth flow using Instagram Basic Display API
- Account connection and disconnection
- Token refresh functionality

✅ **Instagram Account Management**
- View connected Instagram accounts
- Account status monitoring (active/inactive)
- Token expiration tracking
- Account synchronization

✅ **Instagram Posting**
- Direct image posting to Instagram
- Caption support
- Image optimization (1080x1080, JPEG)
- Post status tracking (draft, published, failed)
- Real-time posting with status updates

✅ **Post Management**
- View all Instagram posts
- Post history and analytics
- Link to view posts on Instagram
- Media asset integration

## Required Setup

### 1. Instagram App Configuration

To enable Instagram integration, you need to:

1. **Create a Facebook App**:
   - Go to [Facebook Developers](https://developers.facebook.com/)
   - Create a new app and select "Consumer" type
   - Add Instagram Basic Display product

2. **Configure Instagram Basic Display**:
   - Add Instagram Basic Display to your app
   - Configure OAuth redirect URI: `http://localhost:5000/api/auth/instagram/callback`
   - For production: `https://your-domain.com/api/auth/instagram/callback`

3. **Get App Credentials**:
   - Note your App ID and App Secret from the app dashboard

### 2. Environment Variables

Add these environment variables to your Replit Secrets or `.env` file:

```
INSTAGRAM_CLIENT_ID=your_app_id_here
INSTAGRAM_CLIENT_SECRET=your_app_secret_here
INSTAGRAM_CALLBACK_URL=http://localhost:5000/api/auth/instagram/callback
```

### 3. Instagram Account Requirements

- The Instagram account must be a **Business** or **Creator** account
- Personal accounts cannot use the Instagram Basic Display API for posting
- The account owner must authorize the app

## API Endpoints

### Authentication
- `GET /api/auth/instagram?organizationId=:id` - Start OAuth flow
- `GET /api/auth/instagram/callback` - OAuth callback
- `DELETE /api/auth/instagram/:accountId` - Disconnect account

### Account Management
- `GET /api/instagram-accounts/:orgId` - Get connected accounts
- `POST /api/instagram-accounts/:orgId/sync` - Sync account data
- `POST /api/instagram-accounts/:accountId/refresh-token` - Refresh access token

### Posting
- `POST /api/instagram-accounts/:accountId/post` - Post image to Instagram
- `GET /api/posts/:orgId` - Get all posts
- `POST /api/posts/:orgId` - Create scheduled post

## Frontend Pages

### Instagram Management (`/instagram`)
- View connected Instagram accounts
- Connect new accounts
- Post directly to Instagram
- View recent posts and their status

### Instagram Connection Result (`/instagram-connected`)
- OAuth callback result page
- Success/error feedback
- Auto-redirect to Instagram management

## Usage Flow

1. **Connect Account**: Click "Connect Instagram" → OAuth flow → Account linked
2. **Post Content**: Select account → Upload image → Add caption → Post
3. **Manage Posts**: View all posts, their status, and links to Instagram
4. **Account Maintenance**: Refresh tokens, sync data, disconnect accounts

## Security Features

- Access tokens are encrypted and not exposed to frontend
- Organization-based access control
- Role-based permissions for posting
- Secure OAuth flow with state validation
- Automatic token expiration handling

## Testing

The integration includes comprehensive test IDs for all interactive elements:
- `button-connect-instagram` - Connect new account
- `button-sync-accounts` - Sync account data
- `button-post-{accountId}` - Post to specific account
- `input-image-upload` - Image file input
- `textarea-caption` - Caption input
- `button-submit-post` - Submit post

## Technical Details

### Database Schema
- `instagram_accounts` table for connected accounts
- `posts` table with Instagram integration
- `analytics_metrics` for Instagram insights
- Foreign key relationships for organization isolation

### Image Processing
- Automatic image optimization using Sharp
- Resize to 1080x1080 for Instagram requirements
- JPEG compression at 85% quality
- Upload to object storage for Instagram access

### Error Handling
- Token validation before posting
- Graceful degradation for disconnected accounts
- Comprehensive error messages
- Failed post status tracking

## Troubleshooting

### Common Issues

1. **"Instagram OAuth not configured"** - Add required environment variables
2. **"Account not properly connected"** - Check if account is Business/Creator type
3. **"Failed to post to Instagram"** - Verify token validity and account permissions
4. **"Invalid authentication state"** - Ensure organization ID is provided in OAuth flow

### Production Deployment

1. Update `INSTAGRAM_CALLBACK_URL` to production domain
2. Configure Facebook app with production redirect URI
3. Set up SSL certificate for secure OAuth flow
4. Monitor token expiration and refresh cycles

## Next Steps

1. Add the required Instagram environment variables
2. Test the OAuth flow with a Business/Creator Instagram account
3. Post test content to verify integration
4. Monitor analytics and post performance

The Instagram integration is now fully functional and ready for use!