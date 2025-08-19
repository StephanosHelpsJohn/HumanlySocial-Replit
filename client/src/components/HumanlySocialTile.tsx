import React from 'react';

interface TileProps {
  tier?: 1 | 2 | 3;
  scope?: 'National' | 'International' | 'State';
  title: string;
  subtitle: string;
  priceRange: string;
  tags?: Array<{
    text: string;
    type?: 'startup-friendly' | 'tech-focus' | 'default';
  }>;
  ctaText?: string;
  onCTAClick?: () => void;
  highlighted?: boolean;
}

export function HumanlySocialTile({
  tier = 1,
  scope = 'National',
  title,
  subtitle,
  priceRange,
  tags = [],
  ctaText = 'Get the Deets',
  onCTAClick,
  highlighted = false
}: TileProps) {
  return (
    <div className={`hs-tile ${highlighted ? 'border-electric-violet' : ''}`}>
      <div className="hs-tile-header">
        <div className={`hs-tier-badge tier-${tier}`}>
          Tier {tier}
        </div>
        <div className="hs-scope-badge">
          {scope}
        </div>
      </div>
      
      <h3 className="hs-tile-title">{title}</h3>
      <p className="hs-tile-subtitle">by {subtitle}</p>
      
      <div className="hs-price">{priceRange}</div>
      
      {tags.length > 0 && (
        <div className="hs-tags">
          {tags.map((tag, index) => (
            <span key={index} className={`hs-tag ${tag.type || 'default'}`}>
              {tag.type === 'startup-friendly' && '🚀'}
              {tag.type === 'tech-focus' && '💻'}
              {tag.text}
            </span>
          ))}
        </div>
      )}
      
      <button 
        className="hs-cta-button"
        onClick={onCTAClick}
        data-testid={`button-cta-${title.replace(/\s+/g, '-').toLowerCase()}`}
      >
        {ctaText}
      </button>
    </div>
  );
}