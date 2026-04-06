import { SiInstagram, SiFacebook, SiLinkedin, SiTiktok } from "react-icons/si";

export interface ContentPiece {
  id: string;
  title?: string | null;
  caption?: string | null;
  imageUrl?: string;
  platforms?: string[] | null;
  scheduledFor: string | null;
  status: string;
  createdAt: string;
  mediaAssets?: string[] | null;
  coverPhoto?: string | null;
}

export const platformIcons: Record<string, { icon: any; color: string; name: string }> = {
  instagram: { icon: SiInstagram, color: '#E4405F', name: 'Instagram' },
  facebook: { icon: SiFacebook, color: '#1877F2', name: 'Facebook' },
  linkedin: { icon: SiLinkedin, color: '#0A66C2', name: 'LinkedIn' },
  tiktok: { icon: SiTiktok, color: '#000000', name: 'TikTok' }
};
