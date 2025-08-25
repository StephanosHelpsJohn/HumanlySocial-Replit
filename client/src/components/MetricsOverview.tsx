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

  const metricCards = [
    {
      title: 'Total Followers',
      value: (metrics?.followers || 12944).toLocaleString(),
      change: '+0%',
      icon: '👥',
      iconBg: 'bg-green-100',
    },
    {
      title: 'Engagement Rate',
      value: `${parseFloat(metrics?.engagementRate?.toString() || '3.5').toFixed(1)}%`,
      change: '+2.3%',
      icon: '💜',
      iconBg: 'bg-purple-100',
    },
    {
      title: 'Total Impressions',
      value: formatNumber(metrics?.impressions || 5200),
      change: '+18.1%',
      icon: '👁️',
      iconBg: 'bg-blue-100',
    },
    {
      title: 'Reach',
      value: formatNumber(metrics?.reach || 3200),
      change: '+12.5%',
      icon: '🎯',
      iconBg: 'bg-orange-100',
    },
    {
      title: 'Profile Visits',
      value: metadata?.profileVisits || 0,
      change: '+15.2%',
      icon: '👤',
      iconBg: 'bg-teal-100',
    },
    {
      title: 'Website Clicks',
      value: metadata?.websiteClicks || 0,
      change: '+7.8%',
      icon: '🔗',
      iconBg: 'bg-blue-100',
    },
    {
      title: 'Story Views',
      value: metadata?.storyViews || 0,
      change: '+9.4%',
      icon: '⚪',
      iconBg: 'bg-purple-100',
    },
    {
      title: 'Story Completion',
      value: `${(metadata?.storyCompletionRate || 0).toFixed(1)}%`,
      change: '+2.1%',
      icon: '✅',
      iconBg: 'bg-green-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Metrics Grid - 2 rows, 4 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((metric, index) => (
          <Card key={index} className="bg-white shadow-sm border border-gray-100 rounded-2xl hover:shadow-md transition-shadow" data-testid={`metric-card-${index}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600 mb-1" data-testid={`metric-title-${index}`}>
                    {metric.title}
                  </p>
                  <p className="text-3xl font-bold text-gray-900" data-testid={`metric-value-${index}`}>
                    {metric.value}
                  </p>
                </div>
                <div className={`w-10 h-10 ${metric.iconBg} rounded-lg flex items-center justify-center text-lg`}>
                  {metric.icon}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-semibold text-green-600" data-testid={`metric-change-${index}`}>
                  {metric.change}
                </span>
                <span className="text-sm text-gray-500">vs last month</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
