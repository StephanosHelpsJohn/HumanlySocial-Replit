import { Card, CardContent } from '@/components/ui/card';
import { AnalyticsMetric } from '@/types';

interface MetricsOverviewProps {
  metrics?: AnalyticsMetric;
}

// Simple line chart component
function MiniLineChart({ data, color }: { data: number[], color: string }) {
  const width = 80;
  const height = 30;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * width;
    const y = height - ((value - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="ml-2">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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

  // Generate sample trend data for each metric (last 7 days)
  const generateTrendData = (baseValue: number, trend: 'up' | 'down' | 'stable') => {
    const data = [];
    let current = baseValue * 0.85; // Start 15% lower
    for (let i = 0; i < 7; i++) {
      if (trend === 'up') {
        current += (Math.random() * 0.1 + 0.05) * baseValue; // 5-15% increase
      } else if (trend === 'down') {
        current -= (Math.random() * 0.05 + 0.02) * baseValue; // 2-7% decrease  
      } else {
        current += (Math.random() - 0.5) * 0.1 * baseValue; // +/- 5% variation
      }
      data.push(Math.max(current, 0));
    }
    return data;
  };

  const followerCount = metrics?.followers || 12974;
  const engagementRate = parseFloat(metrics?.engagementRate?.toString() || '7.5');
  const impressions = metrics?.impressions || 6800;
  const reach = metrics?.reach || 5700;
  const profileVisits = metadata?.profileVisits || 230;
  const websiteClicks = metadata?.websiteClicks || 94;
  const storyViews = metadata?.storyViews || 277;
  const storyCompletion = metadata?.storyCompletionRate || 73.9;

  const metricCards = [
    {
      title: 'Total Followers',
      value: followerCount.toLocaleString(),
      change: '+0%',
      icon: '👥',
      iconBg: 'bg-green-100',
      chartData: generateTrendData(followerCount, 'stable'),
      chartColor: '#10b981',
    },
    {
      title: 'Engagement Rate',
      value: `${engagementRate.toFixed(1)}%`,
      change: '+2.3%',
      icon: '💜',
      iconBg: 'bg-purple-100',
      chartData: generateTrendData(engagementRate, 'up'),
      chartColor: '#8b5cf6',
    },
    {
      title: 'Total Impressions',
      value: formatNumber(impressions),
      change: '+18.1%',
      icon: '👁️',
      iconBg: 'bg-blue-100',
      chartData: generateTrendData(impressions, 'up'),
      chartColor: '#3b82f6',
    },
    {
      title: 'Reach',
      value: formatNumber(reach),
      change: '+12.5%',
      icon: '🎯',
      iconBg: 'bg-orange-100',
      chartData: generateTrendData(reach, 'up'),
      chartColor: '#f59e0b',
    },
    {
      title: 'Profile Visits',
      value: profileVisits.toLocaleString(),
      change: '+15.2%',
      icon: '👤',
      iconBg: 'bg-teal-100',
      chartData: generateTrendData(profileVisits, 'up'),
      chartColor: '#14b8a6',
    },
    {
      title: 'Website Clicks',
      value: websiteClicks.toLocaleString(),
      change: '+7.8%',
      icon: '🔗',
      iconBg: 'bg-blue-100',
      chartData: generateTrendData(websiteClicks, 'up'),
      chartColor: '#3b82f6',
    },
    {
      title: 'Story Views',
      value: storyViews.toLocaleString(),
      change: '+9.4%',
      icon: '⚪',
      iconBg: 'bg-purple-100',
      chartData: generateTrendData(storyViews, 'up'),
      chartColor: '#a855f7',
    },
    {
      title: 'Story Completion',
      value: `${storyCompletion.toFixed(1)}%`,
      change: '+2.1%',
      icon: '✅',
      iconBg: 'bg-green-100',
      chartData: generateTrendData(storyCompletion, 'up'),
      chartColor: '#22c55e',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Metrics Grid - 2 rows, 4 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((metric, index) => (
          <Card key={index} className="bg-white shadow-sm border border-gray-100 rounded-2xl hover:shadow-md transition-shadow" data-testid={`metric-card-${index}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600 mb-1" data-testid={`metric-title-${index}`}>
                    {metric.title}
                  </p>
                  <div className="flex items-center">
                    <p className="text-3xl font-bold text-gray-900" data-testid={`metric-value-${index}`}>
                      {metric.value}
                    </p>
                    <MiniLineChart data={metric.chartData} color={metric.chartColor} />
                  </div>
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
