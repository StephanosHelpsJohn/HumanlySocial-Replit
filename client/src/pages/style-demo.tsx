import React from 'react';
import { HumanlySocialTile } from '@/components/HumanlySocialTile';

export function StyleDemoPage() {
  const demoTiles = [
    {
      tier: 1 as const,
      scope: 'National' as const,
      title: 'Amber Grant',
      subtitle: 'WomensNet',
      priceRange: '$10,000 - $35,000',
      tags: [
        { text: 'Startup-Friendly', type: 'startup-friendly' as const },
        { text: 'Tech Focus', type: 'tech-focus' as const }
      ]
    },
    {
      tier: 3 as const,
      scope: 'National' as const,
      title: 'SBIR/STTR Programs',
      subtitle: 'U.S. Federal Agencies',
      priceRange: '$150,000 - $1,000,000',
      tags: [
        { text: 'Startup-Friendly', type: 'startup-friendly' as const },
        { text: 'Tech Focus', type: 'tech-focus' as const }
      ],
      highlighted: true
    },
    {
      tier: 1 as const,
      scope: 'State' as const,
      title: 'StartHER Grant',
      subtitle: 'Center for Women Entrepreneurs (TWU)',
      priceRange: '$5,000 - $5,000',
      tags: [
        { text: 'Startup-Friendly', type: 'startup-friendly' as const }
      ]
    },
    {
      tier: 2 as const,
      scope: 'International' as const,
      title: 'Cartier Women\'s Initiative',
      subtitle: 'Cartier',
      priceRange: '$30,000 - $100,000',
      tags: [
        { text: 'Tech Focus', type: 'tech-focus' as const }
      ]
    },
    {
      tier: 2 as const,
      scope: 'National' as const,
      title: 'She\'s Connected by AT&T',
      subtitle: 'AT&T',
      priceRange: '$50,000 - $50,000',
      tags: [
        { text: 'Startup-Friendly', type: 'startup-friendly' as const }
      ]
    },
    {
      tier: 1 as const,
      scope: 'National' as const,
      title: 'IFundWomen Universal Database',
      subtitle: 'IFundWomen',
      priceRange: '$5,000 - $100,000',
      tags: [
        { text: 'Startup-Friendly', type: 'startup-friendly' as const },
        { text: 'Tech Focus', type: 'tech-focus' as const }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-off-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="font-hero text-6xl text-deep-space mb-4">
            The Goods
          </h1>
          <div className="inline-flex items-center bg-bubblegum-pink text-deep-space px-6 py-3 rounded-full border-3 border-deep-space font-hero text-lg">
            11 Results
          </div>
        </div>

        {/* Tiles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {demoTiles.map((tile, index) => (
            <HumanlySocialTile
              key={index}
              tier={tile.tier}
              scope={tile.scope}
              title={tile.title}
              subtitle={tile.subtitle}
              priceRange={tile.priceRange}
              tags={tile.tags}
              highlighted={tile.highlighted}
              onCTAClick={() => console.log(`Clicked ${tile.title}`)}
            />
          ))}
        </div>

        {/* Style Guide Preview */}
        <div className="mt-16 p-8 bg-white border-4 border-deep-space rounded-lg shadow-lg">
          <h2 className="font-hero text-3xl text-deep-space mb-6">Humanly Social Style Guide</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-hero text-xl text-deep-space mb-4">Colors</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-voltage-blue border-2 border-deep-space rounded"></div>
                  <span className="font-body">Voltage Blue #52B2FF</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-juicy-orange border-2 border-deep-space rounded"></div>
                  <span className="font-body">Juicy Orange #FF6A00</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-electric-violet border-2 border-deep-space rounded"></div>
                  <span className="font-body">Electric Violet #5D00FF</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-bubblegum-pink border-2 border-deep-space rounded"></div>
                  <span className="font-body">Bubblegum Pink #FF8AD8</span>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="font-hero text-xl text-deep-space mb-4">Typography</h3>
              <div className="space-y-2">
                <div className="font-hero text-lg text-deep-space">Titan One - Headlines</div>
                <div className="font-body text-base text-deep-space">Poppins - Body Text & UI</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}