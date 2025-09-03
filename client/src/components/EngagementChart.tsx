import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AnalyticsMetric } from '@/types';
import { useState } from 'react';
import { Info } from 'lucide-react';

interface EngagementChartProps {
  data?: AnalyticsMetric[];
}

export default function EngagementChart({ data }: EngagementChartProps) {
  const [selectedPeriod, setSelectedPeriod] = useState('7');
  
  // Generate sample data for the 7-day chart showing days of the week
  const weekDays = ['Sat', 'Fri', 'Thu', 'Wed', 'Tue', 'Mon', 'Sun'];
  const engagementValues = [65, 45, 80, 95, 70, 55, 40]; // Sample heights for bars
  
  const chartData = data?.slice(0, 7).reverse() || [];
  const hasData = chartData.length > 0;

  return (
    <Card className="bg-white shadow-sm border border-gray-100 rounded-2xl">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CardTitle className="text-xl font-bold text-gray-900" data-testid="text-chart-title">
              Engagement Trends
            </CardTitle>
            <Popover>
              <PopoverTrigger asChild>
                <button className="text-gray-400 hover:text-gray-600 transition-colors" data-testid="info-icon-engagement-chart">
                  <Info className="w-4 h-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-4 bg-white border border-gray-200 shadow-lg rounded-lg" align="start">
                <div className="space-y-2">
                  <h4 className="font-semibold text-gray-900">Engagement Trends</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    This chart shows your daily engagement rate over time. Engagement rate is calculated as the percentage of your audience that interacts with your content through likes, comments, saves, and shares. Higher bars indicate days with better audience engagement and content performance.
                  </p>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              size="sm" 
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                selectedPeriod === '7' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              onClick={() => setSelectedPeriod('7')}
              data-testid="button-7-days"
            >
              7 Days
            </Button>
            <Button 
              size="sm" 
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                selectedPeriod === '30' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              onClick={() => setSelectedPeriod('30')}
              data-testid="button-30-days"
            >
              30 Days
            </Button>
            <Button 
              size="sm" 
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                selectedPeriod === '90' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              onClick={() => setSelectedPeriod('90')}
              data-testid="button-90-days"
            >
              90 Days
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="h-48 flex items-end justify-center space-x-6 pb-8" data-testid="chart-container">
          {hasData ? (
            chartData.map((metric, index) => {
              const height = Math.max((parseFloat(metric.engagementRate?.toString() || '0') / 8) * 100, 10);
              const dayLabel = new Date(metric.date).toLocaleDateString('en-US', { weekday: 'short' });
              
              return (
                <div key={index} className="flex flex-col items-center">
                  <div
                    className="bg-gradient-to-t from-indigo-500 to-indigo-400 rounded-t-md w-8 mb-3 transition-all hover:opacity-80"
                    style={{ height: `${height}px` }}
                    title={`${metric.engagementRate}%`}
                  ></div>
                  <span className="text-sm text-gray-600 font-medium">
                    {dayLabel}
                  </span>
                </div>
              );
            })
          ) : (
            weekDays.map((day, index) => {
              const height = engagementValues[index];
              
              return (
                <div key={index} className="flex flex-col items-center">
                  <div
                    className="bg-gradient-to-t from-indigo-500 to-indigo-400 rounded-t-md w-8 mb-3 transition-all hover:opacity-80"
                    style={{ height: `${height}px` }}
                    title={`Engagement data for ${day}`}
                  ></div>
                  <span className="text-sm text-gray-600 font-medium">
                    {day}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
