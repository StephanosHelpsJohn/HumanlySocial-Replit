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
      return await apiRequest('POST', `/api/ai-reports/${currentOrganization?.id}/generate`, { type });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai-reports', currentOrganization?.id] });
    },
  });

  const latestReport = reports?.[0];
  const insights = latestReport?.insights || [];
  const recommendations = latestReport?.recommendations || [];

  // Default insights when no AI reports exist
  const defaultInsights = [
    {
      icon: 'fas fa-arrow-up',
      color: 'text-hs-accent',
      bgColor: 'bg-hs-accent/5',
      borderColor: 'border-hs-accent/20',
      title: 'Peak Engagement Time',
      description: 'Your audience is most active on Wednesdays at 3:00 PM. Consider posting during this window for maximum reach.',
    },
    {
      icon: 'fas fa-hashtag',
      color: 'text-hs-secondary',
      bgColor: 'bg-hs-secondary/5',
      borderColor: 'border-hs-secondary/20',
      title: 'Trending Hashtags',
      description: '#sustainability #ecolife #greenliving are performing 40% better than average for your content.',
    },
    {
      icon: 'fas fa-lightbulb',
      color: 'text-hs-primary',
      bgColor: 'bg-hs-primary/5',
      borderColor: 'border-hs-primary/20',
      title: 'Content Suggestion',
      description: 'Behind-the-scenes content gets 67% more engagement. Try sharing your process!',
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
    <Card className="shadow-sm border border-gray-200">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-r from-hs-primary to-hs-secondary rounded-lg flex items-center justify-center">
            <i className="fas fa-brain text-white text-sm"></i>
          </div>
          <CardTitle className="text-lg font-semibold text-neutral-800" data-testid="text-ai-insights-title">
            AI Insights
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {displayInsights.slice(0, 3).map((insight, index) => (
            <div 
              key={index}
              className={`p-4 ${insight.bgColor} border ${insight.borderColor} rounded-lg`}
              data-testid={`ai-insight-${index}`}
            >
              <div className="flex items-start space-x-3">
                <div className={`w-6 h-6 ${insight.bgColor} rounded-full flex items-center justify-center mt-0.5`}>
                  <i className={`${insight.icon} ${insight.color} text-xs`}></i>
                </div>
                <div>
                  <p className="text-sm font-medium text-neutral-800" data-testid={`insight-title-${index}`}>
                    {insight.title}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1" data-testid={`insight-description-${index}`}>
                    {insight.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <Button 
          onClick={() => generateReportMutation.mutate('content_strategy')}
          disabled={generateReportMutation.isPending}
          className="w-full mt-4 bg-gradient-to-r from-hs-primary to-hs-secondary text-white hover:opacity-90 transition-opacity text-sm font-medium"
          data-testid="button-generate-strategy"
        >
          {generateReportMutation.isPending ? (
            <>
              <i className="fas fa-spinner fa-spin mr-2"></i>
              Generating...
            </>
          ) : (
            'Generate Content Strategy'
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
