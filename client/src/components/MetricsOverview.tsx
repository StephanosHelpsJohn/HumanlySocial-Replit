import { Card, CardContent } from '@/components/ui/card';
import { AnalyticsMetric } from '@/types';

interface MetricsOverviewProps {
  metrics?: AnalyticsMetric;
}

export default function MetricsOverview({ metrics }: MetricsOverviewProps) {
  const metricCards = [
    {
      title: 'Total Followers',
      value: metrics?.followers || 0,
      change: '+5.2%',
      icon: 'fas fa-user-friends',
      color: 'text-hs-accent',
      bgColor: 'bg-hs-accent/10',
    },
    {
      title: 'Engagement Rate',
      value: `${metrics?.engagementRate || 0}%`,
      change: '+0.3%',
      icon: 'fas fa-heart',
      color: 'text-hs-secondary',
      bgColor: 'bg-hs-secondary/10',
    },
    {
      title: 'Total Posts',
      value: metrics?.posts || 0,
      change: '+12',
      icon: 'fas fa-camera',
      color: 'text-hs-primary',
      bgColor: 'bg-hs-primary/10',
    },
    {
      title: 'Reach',
      value: metrics?.reach ? `${(metrics.reach / 1000).toFixed(0)}K` : '0',
      change: '+8.1%',
      icon: 'fas fa-eye',
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10',
    },
  ];

  return (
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
  );
}
