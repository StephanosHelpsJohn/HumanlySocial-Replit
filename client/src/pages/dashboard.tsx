import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/store/useStore";
import MetricsOverview from "@/components/MetricsOverview";
import EngagementChart from "@/components/EngagementChart";
import AIInsights from "@/components/AIInsights";
import CreatorCard from "@/components/CreatorCard";
import ChatPreview from "@/components/ChatPreview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Dashboard() {
  const { user } = useAuth();
  const { currentOrganization } = useStore();

  const { data: metrics } = useQuery({
    queryKey: ['/api/analytics', currentOrganization?.id, 'metrics'],
    enabled: !!currentOrganization?.id,
  });

  const { data: creators } = useQuery({
    queryKey: ['/api/creators', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const { data: chats } = useQuery({
    queryKey: ['/api/chats', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const { data: aiReports } = useQuery({
    queryKey: ['/api/ai-reports', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">Please select an organization to view the dashboard.</p>
      </div>
    );
  }

  const featuredCreators = creators?.slice(0, 3) || [];
  const recentChats = chats?.slice(0, 3) || [];

  return (
    <div className="space-y-8">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-voltage-blue to-juicy-orange rounded-2xl p-8 text-white">
        <div>
          <h2 className="text-4xl font-headline text-white mb-2" data-testid="text-dashboard-title">
            Your brand's having a moment
          </h2>
          <p className="text-xl font-body text-white/90" data-testid="text-dashboard-description">
            Low-key obsessed with these numbers. Here's what's working.
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm font-body text-white/80">
            Last sync: <span className="font-medium" data-testid="text-last-sync">2 hours ago</span>
          </div>
          <Button 
            className="bg-white text-voltage-blue hover:bg-gray-50 font-body font-semibold rounded-xl px-6 py-3"
            data-testid="button-refresh-data"
          >
            <i className="fas fa-sync-alt mr-2"></i>
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Metrics Overview */}
      <MetricsOverview metrics={metrics?.latest} />

      {/* Charts and Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <EngagementChart data={metrics?.metrics} />
        </div>
        <div>
          <AIInsights reports={aiReports} />
        </div>
      </div>

      {/* Creator Finder Section */}
      <Card className="shadow-xl border-0 rounded-2xl overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-electric-violet/10 to-bubblegum-pink/10 border-b border-electric-violet/20">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl font-headline text-deep-space" data-testid="text-creator-section-title">Creator connections</CardTitle>
              <p className="text-lg font-body text-deep-space/70 mt-2" data-testid="text-creator-section-description">
                Don't be a stranger. Connect with creators who get your vibe.
              </p>
            </div>
            <Button 
              className="bg-electric-violet text-white hover:bg-electric-violet/90 font-body font-semibold rounded-xl px-6 py-3"
              data-testid="button-view-all-creators"
            >
              View All Creators
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="relative">
              <input 
                type="text" 
                placeholder="Location (e.g., San Francisco)" 
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                data-testid="input-location-search"
              />
              <i className="fas fa-map-marker-alt absolute right-3 top-3 text-neutral-400"></i>
            </div>
            <select 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              data-testid="select-skills-filter"
            >
              <option value="">All Skills</option>
              <option value="photography">Photography</option>
              <option value="video">Video Production</option>
              <option value="social">Social Media</option>
              <option value="design">Graphic Design</option>
            </select>
            <select 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              data-testid="select-price-filter"
            >
              <option value="">Price Range</option>
              <option value="0-500">$0 - $500</option>
              <option value="500-1500">$500 - $1,500</option>
              <option value="1500-5000">$1,500 - $5,000</option>
              <option value="5000+">$5,000+</option>
            </select>
            <Button 
              className="bg-primary text-white hover:bg-primary/90"
              data-testid="button-search-creators"
            >
              <i className="fas fa-search mr-2"></i>Search
            </Button>
          </div>

          {/* Creator Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredCreators.length > 0 ? (
              featuredCreators.map((creator) => (
                <CreatorCard key={creator.id} creator={creator} />
              ))
            ) : (
              <div className="col-span-3 text-center py-8" data-testid="text-no-creators">
                <i className="fas fa-users text-4xl text-neutral-300 mb-4"></i>
                <p className="text-neutral-600">No creators found. Try adjusting your search filters.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity and Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Feed */}
        <Card className="shadow-sm border border-gray-200">
          <CardHeader>
            <CardTitle data-testid="text-activity-title">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-3 p-3 bg-neutral-50 rounded-lg" data-testid="activity-item-1">
                <div className="w-8 h-8 bg-accent/20 rounded-full flex items-center justify-center">
                  <i className="fas fa-upload text-accent text-sm"></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-neutral-800">New post published to Instagram</p>
                  <p className="text-xs text-neutral-600">Summer collection showcase - 2 hours ago</p>
                </div>
              </div>

              <div className="flex items-center space-x-3 p-3 bg-neutral-50 rounded-lg" data-testid="activity-item-2">
                <div className="w-8 h-8 bg-secondary/20 rounded-full flex items-center justify-center">
                  <i className="fas fa-user-plus text-secondary text-sm"></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-neutral-800">New creator application</p>
                  <p className="text-xs text-neutral-600">Alex Thompson - Photographer - 4 hours ago</p>
                </div>
              </div>

              <div className="flex items-center space-x-3 p-3 bg-neutral-50 rounded-lg" data-testid="activity-item-3">
                <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
                  <i className="fas fa-chart-line text-primary text-sm"></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-neutral-800">Analytics report generated</p>
                  <p className="text-xs text-neutral-600">Weekly performance summary - 6 hours ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Chat Preview */}
        <ChatPreview chats={recentChats} />
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button 
          size="lg"
          className="w-14 h-14 bg-gradient-to-r from-primary to-secondary rounded-full shadow-lg hover:shadow-xl"
          data-testid="button-floating-action"
        >
          <i className="fas fa-plus text-xl"></i>
        </Button>
      </div>
    </div>
  );
}
