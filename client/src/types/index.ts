export interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  organizations?: OrganizationWithRole[];
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  logo?: string;
  settings?: Record<string, any>;
}

export interface OrganizationWithRole extends Organization {
  role: 'superadmin' | 'org_admin' | 'manager' | 'contributor' | 'viewer' | 'creator';
}

export interface Creator {
  id: string;
  name: string;
  email: string;
  bio?: string;
  location?: string;
  skills?: string[];
  portfolio?: any[];
  rate?: number;
  rateType?: string;
  rating?: number;
  reviewCount?: number;
  status: 'pending' | 'approved' | 'rejected';
  profileImage?: string;
  socialLinks?: Record<string, string>;
  availability?: boolean;
}

export interface Chat {
  id: string;
  organizationId: string;
  type: 'direct' | 'group';
  name?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId?: string;
  senderCreatorId?: string;
  type: 'text' | 'image' | 'file';
  content: string;
  attachments?: any[];
  readBy?: string[];
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  organizationId: string;
  uploadedBy: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  tags?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface AnalyticsMetric {
  id: string;
  organizationId: string;
  date: string;
  followers: number;
  following: number;
  posts: number;
  impressions: number;
  reach: number;
  engagement: number;
  engagementRate: number;
  metadata?: Record<string, any>;
}

export interface AIReport {
  id: string;
  organizationId: string;
  type: string;
  title: string;
  content: string;
  insights?: string[];
  recommendations?: string[];
  generatedBy: string;
  createdAt: string;
}

export interface Post {
  id: string;
  organizationId: string;
  instagramAccountId?: string;
  title?: string;
  caption?: string;
  mediaAssets?: any[];
  hashtags?: string[];
  scheduledFor?: string;
  publishedAt?: string;
  igPostId?: string;
  status: string;
  metrics?: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
