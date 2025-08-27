import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { apiRequest } from '@/lib/queryClient';
import { AIReport } from '@/types';

interface AIInsightsProps {
  reports?: AIReport[];
}

export default function AIInsights({ reports }: AIInsightsProps) {
  const { currentOrganization } = useStore();
  const queryClient = useQueryClient();

  const generateReportMutation = useMutation({
    mutationFn: async (type: string) => {
      return await apiRequest(`/api/ai-reports/${currentOrganization?.id}/generate`, 'POST', { type });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai-reports', currentOrganization?.id] });
    },
  });

  const latestReport = reports?.[0];
  const insights = latestReport?.insights || [];
  const recommendations = latestReport?.recommendations || [];

  // Default insights matching the image
  const defaultInsights = [
    {
      icon: '📈',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      number: 1,
      title: 'Insight 1',
      description: 'Your audience is most active on weekdays',
    },
    {
      icon: '🎯',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200', 
      number: 2,
      title: 'Insight 2',
      description: 'Educational content about sustainability performs 25% better',
    },
    {
      icon: '💡',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      number: 3,
      title: 'Insight 3', 
      description: 'User-generated content drives 60% more engagement',
    },
  ];

  const displayInsights = insights.length > 0 
    ? insights.map((insight, index) => ({
        icon: index === 0 ? 'fas fa-arrow-up' : index === 1 ? 'fas fa-hashtag' : 'fas fa-lightbulb',
        color: index === 0 ? 'text-hs-accent' : index === 1 ? 'text-hs-secondary' : 'text-hs-primary',
        bgColor: index === 0 ? 'bg-hs-accent/5' : index === 1 ? 'bg-hs-secondary/5' : 'bg-hs-primary/5',
        borderColor: index === 0 ? 'border-hs-accent/20' : index === 1 ? 'border-hs-secondary/20' : 'border-hs-primary/20',
        title: `Insight ${index + 1}`,
        description: insight,
      }))
    : defaultInsights;

  return (
    <Card className="bg-white shadow-sm border border-gray-100 rounded-2xl">
      <CardHeader className="pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm">🤖</span>
          </div>
          <CardTitle className="text-xl font-bold text-gray-900" data-testid="text-ai-insights-title">
            AI Insights
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {defaultInsights.map((insight, index) => (
            <div 
              key={index}
              className={`p-4 ${insight.bgColor} border ${insight.borderColor} rounded-xl`}
              data-testid={`ai-insight-${index}`}
            >
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 flex items-center justify-center mt-0.5">
                  <span className="text-lg">{insight.icon}</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900 mb-1" data-testid={`insight-title-${index}`}>
                    {insight.title}
                  </p>
                  <p className="text-sm text-gray-600" data-testid={`insight-description-${index}`}>
                    {insight.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
