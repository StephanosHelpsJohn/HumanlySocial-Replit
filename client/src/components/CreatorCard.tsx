import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Creator } from '@/types';

interface CreatorCardProps {
  creator: Creator;
}

export default function CreatorCard({ creator }: CreatorCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatRate = (rate?: number, rateType?: string) => {
    if (!rate) return 'Rate on request';
    return `From $${rate.toLocaleString()}/${rateType || 'project'}`;
  };

  const getSkillColor = (skill: string, index: number) => {
    const colors = [
      'bg-hs-primary/10 text-hs-primary',
      'bg-hs-secondary/10 text-hs-secondary',
      'bg-hs-accent/10 text-hs-accent',
    ];
    return colors[index % colors.length];
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center text-amber-500 text-sm">
        <i className="fas fa-star mr-1"></i>
        <span>{rating.toFixed(1)}</span>
      </div>
    );
  };

  return (
    <div 
      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
      data-testid={`creator-card-${creator.id}`}
    >
      <div className="flex items-center space-x-3 mb-3">
        <Avatar className="w-12 h-12">
          <AvatarImage src={creator.profileImage} alt={creator.name} />
          <AvatarFallback className="bg-hs-primary/20 text-hs-primary">
            {getInitials(creator.name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h4 className="font-medium text-neutral-800" data-testid={`creator-name-${creator.id}`}>
            {creator.name}
          </h4>
          <p className="text-sm text-neutral-600" data-testid={`creator-location-${creator.id}`}>
            {creator.location || 'Location not specified'}
          </p>
        </div>
        <div className="text-right">
          {creator.rating && creator.rating > 0 ? (
            renderStars(creator.rating)
          ) : (
            <span className="text-sm text-neutral-400">No rating</span>
          )}
        </div>
      </div>
      
      <div className="mb-3">
        <div className="flex flex-wrap gap-2">
          {creator.skills && creator.skills.length > 0 ? (
            creator.skills.slice(0, 3).map((skill, index) => (
              <Badge 
                key={index}
                className={`text-xs rounded-full ${getSkillColor(skill, index)}`}
                data-testid={`creator-skill-${creator.id}-${index}`}
              >
                {skill}
              </Badge>
            ))
          ) : (
            <Badge className="text-xs rounded-full bg-neutral-100 text-neutral-600">
              No skills listed
            </Badge>
          )}
          {creator.skills && creator.skills.length > 3 && (
            <Badge className="text-xs rounded-full bg-neutral-100 text-neutral-600">
              +{creator.skills.length - 3}
            </Badge>
          )}
        </div>
      </div>
      
      <p className="text-sm text-neutral-600 mb-4 line-clamp-2" data-testid={`creator-bio-${creator.id}`}>
        {creator.bio || 'No bio available'}
      </p>
      
      <div className="flex items-center justify-between">
        <span 
          className="text-sm font-medium text-neutral-800"
          data-testid={`creator-rate-${creator.id}`}
        >
          {formatRate(creator.rate, creator.rateType)}
        </span>
        <Button 
          size="sm"
          className="bg-hs-primary text-white hover:bg-hs-primary/90 transition-colors"
          data-testid={`button-message-creator-${creator.id}`}
        >
          Message
        </Button>
      </div>

      {/* Status indicator */}
      {creator.status === 'pending' && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <Badge className="bg-yellow-100 text-yellow-800 text-xs">
            Pending Approval
          </Badge>
        </div>
      )}
      
      {!creator.availability && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <Badge className="bg-red-100 text-red-800 text-xs">
            Currently Unavailable
          </Badge>
        </div>
      )}
    </div>
  );
}
