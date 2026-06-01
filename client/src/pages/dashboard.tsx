import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/store/useStore";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import MetricsOverview from "@/components/MetricsOverview";
import EngagementChart from "@/components/EngagementChart";
import AIInsights from "@/components/AIInsights";
import CreatorCard from "@/components/CreatorCard";
import ChatPreview from "@/components/ChatPreview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { InstagramAccount, Creator, Chat, AIReport, AnalyticsMetric } from "@shared/schema";

interface AnalyticsResponse {
  metrics: AnalyticsMetric[];
  latest: AnalyticsMetric & {
    metadata?: {
      lastSyncTime?: string;
      isDemoData?: boolean;
      insights?: string[];
      topHashtags?: string[];
      [key: string]: any;
    };
  };
}

export default function Dashboard() {
  const { user } = useAuth();
  const { currentOrganization } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Demo mode state
  const [demoMode, setDemoMode] = useState(false);
  
  // Manual data entry state
  const [manualEntryOpen, setManualEntryOpen] = useState(false);

  // Manual entry form schema
  const manualEntrySchema = z.object({
    followers: z.string().min(1, "Followers is required"),
    following: z.string().min(1, "Following is required"),
    posts: z.string().min(1, "Posts is required"),
    impressions: z.string().min(1, "Impressions is required"),
    reach: z.string().min(1, "Reach is required"),
    engagement: z.string().min(1, "Engagement is required"),
    engagementRate: z.string().min(1, "Engagement rate is required"),
  });

  const manualEntryForm = useForm<z.infer<typeof manualEntrySchema>>({
    resolver: zodResolver(manualEntrySchema),
    defaultValues: {
      followers: "",
      following: "",
      posts: "",
      impressions: "",
      reach: "",
      engagement: "",
      engagementRate: "",
    },
  });

  // Manual entry mutation
  const manualEntryMutation = useMutation({
    mutationFn: (data: z.infer<typeof manualEntrySchema>) => 
      apiRequest(`/api/analytics/${currentOrganization?.id}/manual-entry`, 'POST', data),
    onSuccess: () => {
      toast({ title: "Success", description: "Instagram metrics saved successfully!" });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      setManualEntryOpen(false);
      manualEntryForm.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save Instagram metrics", variant: "destructive" });
    }
  });

  const { data: metrics } = useQuery<AnalyticsResponse>({
    queryKey: ['/api/analytics', currentOrganization?.id, 'metrics', demoMode ? 'demo' : 'real'],
    queryFn: demoMode 
      ? () => fetch(`/api/analytics/${currentOrganization?.id}/demo`).then(res => res.json())
      : undefined,
    enabled: !!currentOrganization?.id,
  });

  const { data: creators } = useQuery<Creator[]>({
    queryKey: ['/api/creators', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const { data: chats } = useQuery<Chat[]>({
    queryKey: ['/api/chats', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const { data: aiReports } = useQuery<AIReport[]>({
    queryKey: ['/api/ai-reports', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  // Fetch Instagram accounts
  const { data: instagramAccounts = [] } = useQuery<InstagramAccount[]>({
    queryKey: ['/api/instagram-accounts', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  // Sync Instagram data mutation
  const syncInstagramMutation = useMutation({
    mutationFn: () => apiRequest(`/api/instagram-accounts/${currentOrganization?.id}/sync`, 'POST'),
    onSuccess: () => {
      toast({ title: "Success", description: "Instagram data synced successfully!" });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/instagram-accounts'] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to sync Instagram data", variant: "destructive" });
    }
  });

  const hasInstagramAccounts = instagramAccounts.length > 0;
  const activeAccounts = instagramAccounts.filter((account) => account.isActive);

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
    <div className="space-y-10 p-6 bg-off-white min-h-screen">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between">
        <div className="bg-gradient-primary p-6 rounded-3xl border-4 border-deep-space shadow-lg">
          <h2 className="text-4xl font-hero text-white mb-2 text-outline" data-testid="text-dashboard-title">
            Dashboard Vibes
          </h2>
          <p className="text-lg font-body text-white font-medium" data-testid="text-dashboard-description">
            Your Instagram performance, but make it exciting
          </p>
        </div>
        <div className="flex items-center space-x-6">
          <div className="bg-white px-4 py-3 rounded-2xl border-3 border-deep-space shadow-md flex items-center space-x-4">
            <div className="text-sm font-body text-deep-space/60">
              Last sync: <span className="font-semibold text-deep-space" data-testid="text-last-sync">
                {metrics?.latest?.metadata?.lastSyncTime ?
                  `${Math.floor((Date.now() - new Date(metrics.latest.metadata.lastSyncTime).getTime()) / (1000 * 60 * 60))} hours ago` :
                  'Never synced'
                }
              </span>
              {demoMode && <Badge variant="secondary" className="ml-2">Demo Mode</Badge>}
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-body text-deep-space">Demo</span>
              <Switch 
                checked={demoMode} 
                onCheckedChange={setDemoMode}
                data-testid="switch-demo-mode"
              />
            </div>
          </div>
          <Button 
            onClick={() => syncInstagramMutation.mutate()}
            disabled={syncInstagramMutation.isPending}
            className="bg-juicy-orange hover:bg-electric-violet text-white font-hero text-lg px-8 py-4 rounded-2xl border-3 border-deep-space shadow-lg hover:shadow-xl transition-all duration-300 hover:transform hover:-translate-y-1"
            data-testid="button-refresh-data"
          >
            {syncInstagramMutation.isPending ? (
              <><i className="fas fa-spinner fa-spin mr-2"></i>SYNCING...</>
            ) : (
              <><i className="fas fa-sync-alt mr-2"></i>REFRESH THE VIBES</>
            )}
          </Button>
        </div>
      </div>

      {/* Demo Mode Alert */}
      {demoMode && (
        <Alert className="bg-electric-violet/10 border-electric-violet/30 border-3 rounded-2xl shadow-lg">
          <div className="flex items-center space-x-4">
            <div className="bg-electric-violet/20 p-3 rounded-full">
              <i className="fas fa-flask text-2xl text-electric-violet"></i>
            </div>
            <div className="flex-1">
              <h3 className="font-hero text-lg text-deep-space">Demo Mode Active</h3>
              <AlertDescription className="text-deep-space/70 font-body">
                You're viewing realistic sample Instagram analytics data. This shows exactly how your dashboard will look once connected!
              </AlertDescription>
            </div>
            <Button 
              onClick={() => setDemoMode(false)}
              variant="outline"
              className="border-electric-violet text-electric-violet hover:bg-electric-violet hover:text-white"
            >
              Exit Demo
            </Button>
          </div>
        </Alert>
      )}

      {/* Instagram Connection Status */}
      {!hasInstagramAccounts && !demoMode ? (
        <Alert className="bg-bubblegum-pink/10 border-bubblegum-pink/30 border-3 rounded-2xl shadow-lg">
          <div className="flex items-center space-x-4">
            <div className="bg-bubblegum-pink/20 p-3 rounded-full">
              <i className="fab fa-instagram text-2xl text-bubblegum-pink"></i>
            </div>
            <div className="flex-1">
              <h3 className="font-hero text-lg text-deep-space">Connect Your Instagram Account</h3>
              <AlertDescription className="text-deep-space/70 font-body">
                Connect your Instagram account to start tracking your performance with real analytics data.
              </AlertDescription>
            </div>
            <div className="flex space-x-3">
              <Button 
                onClick={() => window.location.href = `/api/auth/instagram?organizationId=${currentOrganization?.id}`}
                className="bg-bubblegum-pink hover:bg-electric-violet text-white font-hero px-6 py-3 rounded-2xl border-2 border-deep-space shadow-md hover:shadow-lg transition-all duration-300"
                data-testid="button-connect-instagram"
              >
                <i className="fab fa-instagram mr-2"></i>
                CONNECT INSTAGRAM
              </Button>
              <Button 
                onClick={() => setDemoMode(true)}
                variant="outline"
                className="border-2 border-voltage-blue text-voltage-blue hover:bg-voltage-blue hover:text-white font-hero px-6 py-3 rounded-2xl"
                data-testid="button-try-demo"
              >
                <i className="fas fa-flask mr-2"></i>
                TRY DEMO
              </Button>
              <Dialog open={manualEntryOpen} onOpenChange={setManualEntryOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline"
                    className="border-2 border-juicy-orange text-juicy-orange hover:bg-juicy-orange hover:text-white font-hero px-6 py-3 rounded-2xl"
                    data-testid="button-manual-entry"
                  >
                    <i className="fas fa-keyboard mr-2"></i>
                    ENTER MANUALLY
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[600px]">
                  <DialogHeader>
                    <DialogTitle className="font-hero text-xl">Enter Instagram Metrics</DialogTitle>
                    <DialogDescription>
                      Manually input your Instagram analytics data to start tracking your performance.
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...manualEntryForm}>
                    <form onSubmit={manualEntryForm.handleSubmit((data) => manualEntryMutation.mutate(data))} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={manualEntryForm.control}
                          name="followers"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Followers</FormLabel>
                              <FormControl>
                                <Input placeholder="12,500" {...field} data-testid="input-followers" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={manualEntryForm.control}
                          name="following"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Following</FormLabel>
                              <FormControl>
                                <Input placeholder="850" {...field} data-testid="input-following" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={manualEntryForm.control}
                          name="posts"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Total Posts</FormLabel>
                              <FormControl>
                                <Input placeholder="156" {...field} data-testid="input-posts" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={manualEntryForm.control}
                          name="impressions"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Impressions</FormLabel>
                              <FormControl>
                                <Input placeholder="45,320" {...field} data-testid="input-impressions" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={manualEntryForm.control}
                          name="reach"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Reach</FormLabel>
                              <FormControl>
                                <Input placeholder="32,150" {...field} data-testid="input-reach" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={manualEntryForm.control}
                          name="engagement"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Engagement</FormLabel>
                              <FormControl>
                                <Input placeholder="2,450" {...field} data-testid="input-engagement" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={manualEntryForm.control}
                        name="engagementRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Engagement Rate (%)</FormLabel>
                            <FormControl>
                              <Input placeholder="4.75" {...field} data-testid="input-engagement-rate" />
                            </FormControl>
                            <FormDescription>
                              Enter as a percentage (e.g., 4.75 for 4.75%)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <DialogFooter>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setManualEntryOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={manualEntryMutation.isPending}
                          className="bg-juicy-orange hover:bg-electric-violet"
                          data-testid="button-save-metrics"
                        >
                          {manualEntryMutation.isPending ? "Saving..." : "Save Metrics"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </Alert>
      ) : activeAccounts.length === 0 ? (
        <Alert className="bg-juicy-orange/10 border-juicy-orange/30 border-3 rounded-2xl shadow-lg">
          <div className="flex items-center space-x-4">
            <div className="bg-juicy-orange/20 p-3 rounded-full">
              <i className="fas fa-exclamation-triangle text-2xl text-juicy-orange"></i>
            </div>
            <div className="flex-1">
              <h3 className="font-hero text-lg text-deep-space">Instagram Account Needs Attention</h3>
              <AlertDescription className="text-deep-space/70 font-body">
                Your Instagram account is connected but not active. Refresh the connection to start receiving data.
              </AlertDescription>
            </div>
            <Button 
              onClick={() => syncInstagramMutation.mutate()}
              disabled={syncInstagramMutation.isPending}
              className="bg-juicy-orange hover:bg-electric-violet text-white font-hero px-6 py-3 rounded-2xl border-2 border-deep-space shadow-md hover:shadow-lg transition-all duration-300"
              data-testid="button-refresh-instagram"
            >
              {syncInstagramMutation.isPending ? (
                <><i className="fas fa-spinner fa-spin mr-2"></i>REFRESHING...</>
              ) : (
                <><i className="fas fa-sync-alt mr-2"></i>REFRESH CONNECTION</>
              )}
            </Button>
          </div>
        </Alert>
      ) : (
        <div className="bg-voltage-blue/10 border-voltage-blue/30 border-3 rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="bg-voltage-blue/20 p-3 rounded-full">
                <i className="fab fa-instagram text-2xl text-voltage-blue"></i>
              </div>
              <div>
                <h3 className="font-hero text-lg text-deep-space">Instagram Connected!</h3>
                <p className="text-deep-space/70 font-body">
                  {activeAccounts.length} account{activeAccounts.length > 1 ? 's' : ''} syncing data
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button 
                onClick={() => syncInstagramMutation.mutate()}
                disabled={syncInstagramMutation.isPending}
                variant="outline"
                className="border-2 border-voltage-blue text-voltage-blue hover:bg-voltage-blue hover:text-white font-body"
                data-testid="button-sync-instagram"
              >
                {syncInstagramMutation.isPending ? (
                  <><i className="fas fa-spinner fa-spin mr-2"></i>Syncing...</>
                ) : (
                  <><i className="fas fa-sync-alt mr-2"></i>Sync Now</>
                )}
              </Button>
              <Button 
                onClick={() => window.location.href = '/instagram'}
                className="bg-voltage-blue hover:bg-electric-violet text-white font-body px-4 py-2 rounded-xl"
                data-testid="button-manage-instagram"
              >
                Manage Accounts
              </Button>
            </div>
          </div>
        </div>
      )}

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
      <Card className="shadow-sm border border-gray-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle data-testid="text-creator-section-title">UGC Creator Finder</CardTitle>
              <p className="text-sm text-neutral-600 mt-1" data-testid="text-creator-section-description">
                Find and connect with content creators in your area
              </p>
            </div>
            <Button 
              className="bg-primary text-white hover:bg-primary/90"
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

          {/* Creator Grid - Demo Tiles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="hs-tile">
              <div className="hs-tile-header">
                <div className="hs-tier-badge">Tier 1</div>
                <div className="hs-scope-badge">National</div>
              </div>
              <h3 className="hs-tile-title">Sarah Chen</h3>
              <p className="hs-tile-subtitle">by Fashion Forward Studios</p>
              <div className="hs-price">$5,000 - $15,000</div>
              <div className="hs-tags">
                <span className="hs-tag startup-friendly">🚀 Creator-Friendly</span>
                <span className="hs-tag tech-focus">📱 Social Media</span>
              </div>
              <button className="hs-cta-button">Get the Deets</button>
            </div>
            
            <div className="hs-tile" style={{borderColor: 'var(--electric-violet)'}}>
              <div className="hs-tile-header">
                <div className="hs-tier-badge tier-3">Tier 3</div>
                <div className="hs-scope-badge">International</div>
              </div>
              <h3 className="hs-tile-title">Marcus Rivera</h3>
              <p className="hs-tile-subtitle">by Global Content Collective</p>
              <div className="hs-price">$50,000 - $200,000</div>
              <div className="hs-tags">
                <span className="hs-tag startup-friendly">🚀 Creator-Friendly</span>
                <span className="hs-tag tech-focus">🎥 Video Production</span>
              </div>
              <button className="hs-cta-button">Get the Deets</button>
            </div>
            
            <div className="hs-tile">
              <div className="hs-tile-header">
                <div className="hs-tier-badge tier-2">Tier 2</div>
                <div className="hs-scope-badge">National</div>
              </div>
              <h3 className="hs-tile-title">Alex Thompson</h3>
              <p className="hs-tile-subtitle">by Creative Commons Agency</p>
              <div className="hs-price">$15,000 - $45,000</div>
              <div className="hs-tags">
                <span className="hs-tag tech-focus">📸 Photography</span>
              </div>
              <button className="hs-cta-button">Get the Deets</button>
            </div>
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
