import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AnalyticsMetric } from '@/types';

interface EngagementChartProps {
  data?: AnalyticsMetric[];
}

export default function EngagementChart({ data }: EngagementChartProps) {
  // Mock chart data for demonstration
  const chartData = data?.slice(0, 7).reverse() || [];
  const hasData = chartData.length > 0;

  return (
    <Card className="shadow-sm border border-gray-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-neutral-800" data-testid="text-chart-title">
            Engagement Trends
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Button size="sm" className="bg-hs-primary text-white" data-testid="button-7-days">
              7 Days
            </Button>
            <Button size="sm" variant="outline" data-testid="button-30-days">
              30 Days
            </Button>
            <Button size="sm" variant="outline" data-testid="button-90-days">
              90 Days
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="h-64 flex items-end justify-center space-x-2 pb-4" data-testid="chart-container">
            {chartData.map((metric, index) => {
              const height = Math.max((metric.engagementRate / 8) * 100, 10); // Scale to chart height
              return (
                <div key={index} className="flex flex-col items-center">
                  <div
                    className="bg-hs-primary rounded-t w-8 mb-2 transition-all hover:bg-hs-primary/80"
                    style={{ height: `${height}%` }}
                    title={`${metric.engagementRate}%`}
                  ></div>
                  <span className="text-xs text-neutral-600">
                    {new Date(metric.date).toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center" data-testid="chart-empty-state">
            <div className="text-center">
              <i className="fas fa-chart-line text-4xl text-neutral-300 mb-4"></i>
              <p className="text-neutral-600">No engagement data available</p>
              <p className="text-sm text-neutral-500 mt-1">
                Connect your Instagram account to view analytics
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
