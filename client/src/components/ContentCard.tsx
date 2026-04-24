import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, GripVertical } from "lucide-react";
import { MediaPreview } from "@/components/MediaPreview";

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

interface ContentCardProps {
  content: ContentPiece;
  onEdit: (content: ContentPiece) => void;
  onDelete: (id: string) => void;
  platformIcons: Record<string, { icon: any; color: string; name: string }>;
}

export function ContentCard({ content, onEdit, onDelete, platformIcons }: ContentCardProps) {
  return (
    <Card
      className="group hover:shadow-lg transition-shadow relative cursor-pointer"
      data-testid={`content-card-${content.id}`}
      draggable
      onClick={() => onEdit(content)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', content.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <CardContent className="p-3">
        {/* Delete Button - only visible on hover */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation(); // Prevent card click
              onDelete(content.id);
            }}
            className="h-6 w-6 p-0 bg-white/90 hover:bg-red-100 text-red-600"
            data-testid={`button-delete-${content.id}`}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>

        {/* Drag Handle */}
        <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <GripVertical className="h-4 w-4 text-gray-400" />
        </div>

        {/* Show media asset if available */}
        {(content.mediaAssets && Array.isArray(content.mediaAssets) && content.mediaAssets.length > 0 && content.mediaAssets.some(id => id !== null)) || content.coverPhoto ? (
          <MediaPreview mediaAssetIds={content.mediaAssets || []} coverPhoto={content.coverPhoto} />
        ) : (
          <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100 flex items-center justify-center">
            <span className="text-gray-400 text-xs">
              No image
            </span>
          </div>
        )}
        <h4 className="font-semibold text-sm mb-1 line-clamp-2">{content.title || 'Untitled'}</h4>
        <p className="text-xs text-gray-600 line-clamp-3 mb-2">{content.caption || 'No caption'}</p>

        {/* Status badge */}
        <div className="flex flex-col gap-2">
          <Badge variant="outline" className="text-xs w-fit">
            {content.status}
          </Badge>
          {/* Platform Icons - Show selected platforms below the status */}
          <div className="flex items-center gap-1">
            {(content.platforms || ['instagram']).map((platform, index) => {
              const iconData = platformIcons[platform];
              if (!iconData) return null;
              const IconComponent = iconData.icon;
              return (
                <div
                  key={index}
                  className="w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: iconData.color }}
                >
                  <IconComponent className="w-3 h-3 text-white" />
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
