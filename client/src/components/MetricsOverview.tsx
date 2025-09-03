import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { AnalyticsMetric } from '@/types';
import { useState } from 'react';
import { format } from 'date-fns';
import { Info } from 'lucide-react';

interface MetricsOverviewProps {
  metrics?: AnalyticsMetric;
}

type TimePeriod = '1w' | '1m' | '3m' | 'custom';

// Robust line chart component
function RobustLineChart({ 
  data, 
  labels, 
  color, 
  title, 
  period 
}: { 
  data: number[], 
  labels: string[], 
  color: string, 
  title: string,
  period: TimePeriod 
}) {
  const width = 300;
  const height = 150;
  const padding = { top: 20, right: 30, bottom: 40, left: 40 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  // Generate chart points
  const points = data.map((value, index) => {
    const x = padding.left + (index / (data.length - 1)) * chartWidth;
    const y = padding.top + (1 - (value - min) / range) * chartHeight;
    return { x, y, value };
  });
  
  const pathPoints = points.map(p => `${p.x},${p.y}`).join(' ');
  
  // Generate grid lines
  const gridLines = [];
  const numGridLines = 4;
  for (let i = 0; i <= numGridLines; i++) {
    const y = padding.top + (i / numGridLines) * chartHeight;
    gridLines.push(
      <line
        key={`grid-${i}`}
        x1={padding.left}
        y1={y}
        x2={padding.left + chartWidth}
        y2={y}
        stroke="#f0f0f0"
        strokeWidth="1"
      />
    );
  }

  return (
    <div className="w-full">
      <svg width={width} height={height} className="w-full">
        {/* Grid lines */}
        {gridLines}
        
        {/* Chart line */}
        <polyline
          points={pathPoints}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Data points */}
        {points.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r="4"
            fill={color}
            className="hover:r-6 transition-all cursor-pointer"
          >
            <title>{`${labels[index]}: ${point.value.toLocaleString()}`}</title>
          </circle>
        ))}
        
        {/* X-axis labels */}
        {labels.map((label, index) => {
          // For 3 months, ensure even spacing and visibility
          const x = labels.length === 1 ? 
            padding.left + chartWidth / 2 : 
            padding.left + (index / (labels.length - 1)) * chartWidth;
          return (
            <text
              key={index}
              x={x}
              y={height - 10}
              textAnchor="middle"
              fontSize="10"
              fill="#666"
            >
              {label}
            </text>
          );
        })}
        
        {/* Y-axis labels */}
        {[0, 1, 2, 3, 4].map(i => {
          const y = padding.top + (i / 4) * chartHeight;
          const value = min + (1 - i / 4) * range;
          return (
            <text
              key={i}
              x={padding.left - 10}
              y={y + 3}
              textAnchor="end"
              fontSize="10"
              fill="#666"
            >
              {value > 1000 ? `${(value/1000).toFixed(1)}K` : Math.round(value)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export default function MetricsOverview({ metrics }: MetricsOverviewProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('1w');
  const [selectedMetric, setSelectedMetric] = useState<number | null>(null);
  const [customStartDate, setCustomStartDate] = useState<Date>();
  const [customEndDate, setCustomEndDate] = useState<Date>();
  const [showCustomCalendar, setShowCustomCalendar] = useState(false);

  // Helper function to format large numbers
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  // Get metadata from Instagram sync
  const metadata = metrics?.metadata || {};

  // Generate time labels based on period
  const generateTimeLabels = (period: TimePeriod) => {
    const labels = [];
    const now = new Date();
    
    if (period === '1w') {
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
      }
    } else if (period === '1m') {
      for (let i = 29; i >= 0; i -= 4) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        labels.push(date.getDate().toString());
      }
    } else if (period === '3m') {
      // Show the previous 3 months (current month and 2 previous months)
      for (let i = 2; i >= 0; i--) {
        const date = new Date(now);
        date.setMonth(date.getMonth() - i);
        labels.push(date.toLocaleDateString('en-US', { month: 'short' }));
      }
    } else if (period === 'custom' && customStartDate && customEndDate) {
      // Generate labels based on custom date range
      const daysDiff = Math.ceil((customEndDate.getTime() - customStartDate.getTime()) / (1000 * 60 * 60 * 24));
      const numLabels = Math.min(daysDiff + 1, 12); // Cap at 12 data points
      
      for (let i = 0; i < numLabels; i++) {
        const date = new Date(customStartDate);
        date.setDate(date.getDate() + Math.floor(i * daysDiff / (numLabels - 1)));
        if (daysDiff <= 7) {
          labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
        } else if (daysDiff <= 31) {
          labels.push(date.getDate().toString());
        } else {
          labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        }
      }
    }
    
    return labels;
  };

  // Generate sample trend data based on period
  const generateTrendData = (baseValue: number, trend: 'up' | 'down' | 'stable', period: TimePeriod) => {
    let dataPoints = 7;
    
    if (period === '1w') {
      dataPoints = 7;
    } else if (period === '1m') {
      dataPoints = 8;
    } else if (period === '3m') {
      dataPoints = 3; // Exactly 3 months
    } else if (period === 'custom' && customStartDate && customEndDate) {
      const daysDiff = Math.ceil((customEndDate.getTime() - customStartDate.getTime()) / (1000 * 60 * 60 * 24));
      dataPoints = Math.min(daysDiff + 1, 12); // Cap at 12 data points
    }
    
    const data = [];
    let current = baseValue * 0.85; // Start 15% lower
    
    for (let i = 0; i < dataPoints; i++) {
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
      baseValue: followerCount,
      trend: 'stable' as const,
      chartColor: '#10b981',
      tooltip: 'The total number of accounts following your Instagram profile. This shows your audience size and overall reach potential.',
    },
    {
      title: 'Engagement Rate',
      value: `${engagementRate.toFixed(1)}%`,
      change: '+2.3%',
      icon: '💜',
      iconBg: 'bg-purple-100',
      baseValue: engagementRate,
      trend: 'up' as const,
      chartColor: '#8b5cf6',
      tooltip: 'The percentage of your followers who interact with your content through likes, comments, saves, and shares. Higher engagement rates indicate better content quality and audience connection.',
    },
    {
      title: 'Total Impressions',
      value: formatNumber(impressions),
      change: '+18.1%',
      icon: '👁️',
      iconBg: 'bg-blue-100',
      baseValue: impressions,
      trend: 'up' as const,
      chartColor: '#3b82f6',
      tooltip: 'The total number of times your content has been displayed to users, including repeat views. This measures your content visibility across Instagram.',
    },
    {
      title: 'Reach',
      value: formatNumber(reach),
      change: '+12.5%',
      icon: '🎯',
      iconBg: 'bg-orange-100',
      baseValue: reach,
      trend: 'up' as const,
      chartColor: '#f59e0b',
      tooltip: 'The number of unique accounts that have seen your content. Unlike impressions, each account is counted only once, showing your true audience reach.',
    },
    {
      title: 'Profile Visits',
      value: profileVisits.toLocaleString(),
      change: '+15.2%',
      icon: '👤',
      iconBg: 'bg-teal-100',
      baseValue: profileVisits,
      trend: 'up' as const,
      chartColor: '#14b8a6',
      tooltip: 'The number of times users have visited your Instagram profile. This indicates interest in learning more about your brand or content beyond individual posts.',
    },
    {
      title: 'Website Clicks',
      value: websiteClicks.toLocaleString(),
      change: '+7.8%',
      icon: '🔗',
      iconBg: 'bg-blue-100',
      baseValue: websiteClicks,
      trend: 'up' as const,
      chartColor: '#3b82f6',
      tooltip: 'The number of taps on website links in your profile or posts. This measures how effectively Instagram drives traffic to your external website or landing pages.',
    },
    {
      title: 'Story Views',
      value: storyViews.toLocaleString(),
      change: '+9.4%',
      icon: '⚪',
      iconBg: 'bg-purple-100',
      baseValue: storyViews,
      trend: 'up' as const,
      chartColor: '#a855f7',
      tooltip: 'The total number of times your Instagram Stories have been viewed. Stories are great for engagement and keeping your audience updated with timely content.',
    },
    {
      title: 'Story Completion',
      value: `${storyCompletion.toFixed(1)}%`,
      change: '+2.1%',
      icon: '✅',
      iconBg: 'bg-green-100',
      baseValue: storyCompletion,
      trend: 'up' as const,
      chartColor: '#22c55e',
      tooltip: 'The percentage of viewers who watched your Instagram Stories from start to finish. Higher completion rates indicate your story content is engaging and keeps viewers interested.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Time Period Controls */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Analytics Overview</h2>
        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            variant={selectedPeriod === '1w' ? 'default' : 'outline'}
            onClick={() => setSelectedPeriod('1w')}
            className="px-3 py-1 text-sm"
          >
            1 Week
          </Button>
          <Button
            size="sm"
            variant={selectedPeriod === '1m' ? 'default' : 'outline'}
            onClick={() => setSelectedPeriod('1m')}
            className="px-3 py-1 text-sm"
          >
            1 Month
          </Button>
          <Button
            size="sm"
            variant={selectedPeriod === '3m' ? 'default' : 'outline'}
            onClick={() => setSelectedPeriod('3m')}
            className="px-3 py-1 text-sm"
          >
            3 Months
          </Button>
          <Popover open={showCustomCalendar} onOpenChange={setShowCustomCalendar}>
            <PopoverTrigger asChild>
              <Button
                size="sm"
                variant={selectedPeriod === 'custom' ? 'default' : 'outline'}
                onClick={() => {
                  setSelectedPeriod('custom');
                  setShowCustomCalendar(true);
                }}
                className="px-3 py-1 text-sm"
              >
                Custom {customStartDate && customEndDate && 
                  `(${format(customStartDate, 'MMM dd')} - ${format(customEndDate, 'MMM dd')})`
                }
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 bg-white" align="end">
              <div className="p-4 space-y-4 bg-white">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Start Date</label>
                  <Calendar
                    mode="single"
                    selected={customStartDate}
                    onSelect={setCustomStartDate}
                    className="rounded-md border bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">End Date</label>
                  <Calendar
                    mode="single"
                    selected={customEndDate}
                    onSelect={setCustomEndDate}
                    disabled={(date) => customStartDate ? date < customStartDate : false}
                    className="rounded-md border bg-white"
                  />
                </div>
                <Button
                  onClick={() => {
                    if (customStartDate && customEndDate) {
                      setShowCustomCalendar(false);
                    }
                  }}
                  disabled={!customStartDate || !customEndDate}
                  className="w-full"
                >
                  Apply Date Range
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Metrics Grid - 2 rows, 4 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((metric, index) => {
          const isSelected = selectedMetric === index;
          return (
            <Card 
              key={index} 
              className={`bg-white shadow-sm border hover:shadow-md transition-all cursor-pointer ${
                isSelected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-100'
              } rounded-2xl`}
              onClick={() => setSelectedMetric(isSelected ? null : index)}
              data-testid={`metric-card-${index}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <p className="text-sm font-medium text-gray-600" data-testid={`metric-title-${index}`}>
                        {metric.title}
                      </p>
                      <Popover>
                        <PopoverTrigger asChild>
                          <button className="text-gray-400 hover:text-gray-600 transition-colors" data-testid={`info-icon-${index}`}>
                            <Info className="w-4 h-4" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 p-4 bg-white border border-gray-200 shadow-lg rounded-lg" align="start">
                          <div className="space-y-2">
                            <h4 className="font-semibold text-gray-900">{metric.title}</h4>
                            <p className="text-sm text-gray-600 leading-relaxed">
                              {metric.tooltip}
                            </p>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <p className="text-2xl font-bold text-gray-900" data-testid={`metric-value-${index}`}>
                      {metric.value}
                    </p>
                  </div>
                  <div className={`w-8 h-8 ${metric.iconBg} rounded-lg flex items-center justify-center text-sm`}>
                    {metric.icon}
                  </div>
                </div>

                {/* Robust Line Chart */}
                <RobustLineChart
                  data={generateTrendData(metric.baseValue, metric.trend, selectedPeriod)}
                  labels={generateTimeLabels(selectedPeriod)}
                  color={metric.chartColor}
                  title={metric.title}
                  period={selectedPeriod}
                />

                <div className="flex items-center space-x-2 mt-3">
                  <span className="text-sm font-semibold text-green-600" data-testid={`metric-change-${index}`}>
                    {metric.change}
                  </span>
                  <span className="text-sm text-gray-500">vs last month</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Expanded View */}
      {selectedMetric !== null && (
        <Card className="bg-white shadow-lg border-2 border-blue-500 rounded-2xl">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                {metricCards[selectedMetric].title} - Detailed View
              </h3>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedMetric(null)}
              >
                ✕
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <RobustLineChart
                data={generateTrendData(metricCards[selectedMetric].baseValue, metricCards[selectedMetric].trend, selectedPeriod)}
                labels={generateTimeLabels(selectedPeriod)}
                color={metricCards[selectedMetric].chartColor}
                title={metricCards[selectedMetric].title}
                period={selectedPeriod}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
