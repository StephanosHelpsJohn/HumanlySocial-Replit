import { Card, CardContent } from '@/components/ui/card';
import { AnalyticsMetric } from '@/types';

interface MetricsOverviewProps {
  metrics?: AnalyticsMetric;
}

export default function MetricsOverview({ metrics }: MetricsOverviewProps) {
  // Helper function to format large numbers
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  // Get metadata from Instagram sync
  const metadata = metrics?.metadata || {};
  const lastSyncTime = metadata?.lastSyncTime ? new Date(metadata.lastSyncTime) : null;
  const timeAgo = lastSyncTime ? 
    `${Math.floor((Date.now() - lastSyncTime.getTime()) / (1000 * 60 * 60))} hours ago` : 
    'Never synced';

  const metricCards = [
    {
      title: 'Total Followers',
      value: metrics?.followers || 0,
      change: metadata?.followerGrowthRate ? `+${metadata.followerGrowthRate.toFixed(1)}%` : '+0%',
      icon: 'fas fa-user-friends',
      color: 'text-hs-accent',
      bgColor: 'bg-hs-accent/10',
    },
    {
      title: 'Engagement Rate',
      value: `${metrics?.engagementRate || 0}%`,
      change: '+2.3%',
      icon: 'fas fa-heart',
      color: 'text-hs-secondary',
      bgColor: 'bg-hs-secondary/10',
    },
    {
      title: 'Total Impressions',
      value: formatNumber(metrics?.impressions || 0),
      change: '+18.1%',
      icon: 'fas fa-eye',
      color: 'text-hs-primary',
      bgColor: 'bg-hs-primary/10',
    },
    {
      title: 'Reach',
      value: formatNumber(metrics?.reach || 0),
      change: '+12.5%',
      icon: 'fas fa-satellite-dish',
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10',
    },
    {
      title: 'Profile Visits',
      value: formatNumber(metadata?.profileVisits || 0),
      change: '+15.2%',
      icon: 'fas fa-user-check',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
    },
    {
      title: 'Website Clicks',
      value: formatNumber(metadata?.websiteClicks || 0),
      change: '+7.8%',
      icon: 'fas fa-link',
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Story Views',
      value: formatNumber(metadata?.storyViews || 0),
      change: '+9.4%',
      icon: 'fas fa-play-circle',
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
    {
      title: 'Story Completion',
      value: `${(metadata?.storyCompletionRate || 0).toFixed(1)}%`,
      change: '+2.1%',
      icon: 'fas fa-check-circle',
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Sync Status */}
      {lastSyncTime && (
        <div className="bg-white px-4 py-2 rounded-2xl border-3 border-deep-space/20 shadow-sm text-center">
          <span className="text-sm font-body text-deep-space/60">
            Last Instagram sync: <span className="font-semibold text-deep-space">{timeAgo}</span>
          </span>
        </div>
      )}
      
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {metricCards.map((metric, index) => (
            <Card key={index} className="shadow-sm border border-gray-200" data-testid={`metric-card-${index}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-neutral-600" data-testid={`metric-title-${index}`}>
                      {metric.title}
                    </p>
                    <p className="text-2xl font-bold text-neutral-800" data-testid={`metric-value-${index}`}>
                      {typeof metric.value === 'number' ? metric.value.toLocaleString() : metric.value}
                    </p>
                  </div>
                  <div className={`w-12 h-12 ${metric.bgColor} rounded-full flex items-center justify-center`}>
                    <i className={`${metric.icon} ${metric.color}`}></i>
                  </div>
                </div>
                <div className="mt-4 flex items-center space-x-2">
                  <span className="text-sm font-medium text-hs-accent" data-testid={`metric-change-${index}`}>
                    {metric.change}
                  </span>
                  <span className="text-sm text-neutral-600">vs last month</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
    </div>
  );
}
