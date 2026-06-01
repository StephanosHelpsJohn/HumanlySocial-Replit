import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle, Instagram, Plus, RefreshCw, Upload, ExternalLink, Settings, Copy, ArrowRight, Book } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useStore } from "@/store/useStore";

interface InstagramAccount {
  id: string;
  igUserId: string;
  username: string;
  accessToken: string;
  tokenExpiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Post {
  id: string;
  title?: string;
  caption?: string;
  mediaAssets: string[];
  hashtags: string[];
  scheduledFor?: string;
  publishedAt?: string;
  igPostId?: string;
  status: string;
  createdAt: string;
  instagramAccount?: InstagramAccount;
}

export default function InstagramPage() {
  const { currentOrganization } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [postDialogOpen, setPostDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<InstagramAccount | null>(null);

  // Check for setup requirement from URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const setupRequired = urlParams.get('setup') === 'required';
  const [setupWizardOpen, setSetupWizardOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Fetch Instagram accounts
  const { data: accounts = [], isLoading: accountsLoading } = useQuery<InstagramAccount[]>({
    queryKey: ['/api/instagram-accounts', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  // Fetch posts
  const { data: posts = [], isLoading: postsLoading } = useQuery<Post[]>({
    queryKey: ['/api/posts', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  // Sync Instagram accounts mutation
  const syncAccountsMutation = useMutation({
    mutationFn: () => apiRequest(`/api/instagram-accounts/${currentOrganization?.id}/sync`, 'POST'),
    onSuccess: () => {
      toast({ title: "Success", description: "Instagram accounts synced successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/instagram-accounts'] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to sync Instagram accounts", variant: "destructive" });
    }
  });

  // Refresh token mutation
  const refreshTokenMutation = useMutation({
    mutationFn: (accountId: string) => apiRequest(`/api/instagram-accounts/${accountId}/refresh-token`, 'POST'),
    onSuccess: () => {
      toast({ title: "Success", description: "Access token refreshed successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/instagram-accounts'] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to refresh access token", variant: "destructive" });
    }
  });

  // Post to Instagram mutation
  const postToInstagramMutation = useMutation({
    mutationFn: async ({ accountId, file, caption }: { accountId: string; file: File; caption: string }) => {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('caption', caption);

      return fetch(`/api/instagram-accounts/${accountId}/post`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      }).then(res => {
        if (!res.ok) throw new Error('Failed to post');
        return res.json();
      });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Posted to Instagram successfully!" });
      setPostDialogOpen(false);
      setSelectedFile(null);
      setCaption("");
      queryClient.invalidateQueries({ queryKey: ['/api/posts'] });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to post to Instagram", 
        variant: "destructive" 
      });
    }
  });

  const handleConnectInstagram = () => {
    if (!currentOrganization?.id) return;
    
    // Redirect to Instagram OAuth
    window.location.href = `/api/auth/instagram?organizationId=${currentOrganization.id}`;
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setSelectedFile(file);
      } else {
        toast({ 
          title: "Invalid file", 
          description: "Please select an image file", 
          variant: "destructive" 
        });
      }
    }
  };

  const handlePost = () => {
    if (!selectedAccount || !selectedFile || !caption.trim()) {
      toast({ 
        title: "Missing information", 
        description: "Please select an account, image, and add a caption", 
        variant: "destructive" 
      });
      return;
    }

    postToInstagramMutation.mutate({
      accountId: selectedAccount.id,
      file: selectedFile,
      caption: caption.trim()
    });
  };

  const activeAccounts = accounts.filter((account) => account.isActive);
  const recentPosts = posts.slice(0, 10);

  if (accountsLoading || postsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Instagram className="h-8 w-8 text-pink-500" />
            Instagram Management
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">
            Connect your Instagram accounts and manage your posts
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => syncAccountsMutation.mutate()}
            disabled={syncAccountsMutation.isPending || activeAccounts.length === 0}
            variant="outline"
            data-testid="button-sync-accounts"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${syncAccountsMutation.isPending ? 'animate-spin' : ''}`} />
            Sync Accounts
          </Button>
          <Button
            onClick={handleConnectInstagram}
            data-testid="button-connect-instagram"
          >
            <Plus className="h-4 w-4 mr-2" />
            Connect Instagram
          </Button>
        </div>
      </div>

      {/* Setup Required Message */}
      {setupRequired && (
        <div className="bg-juicy-orange/10 border-juicy-orange/30 border-3 rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-start space-x-4">
            <div className="bg-juicy-orange/20 p-3 rounded-full">
              <Settings className="h-6 w-6 text-juicy-orange" />
            </div>
            <div className="flex-1">
              <h3 className="font-hero text-xl text-deep-space mb-2">Instagram OAuth Setup Required</h3>
              <p className="text-deep-space/70 font-body mb-4">
                To connect your Instagram account, you need to configure Instagram OAuth credentials. This requires setting up an Instagram App in Meta for Developers.
              </p>
              <div className="bg-white rounded-xl p-4 border-2 border-deep-space/20 mb-4">
                <h4 className="font-semibold text-deep-space mb-2">Required Setup Steps:</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-deep-space/80">
                  <li>Create an Instagram App at <a href="https://developers.facebook.com" target="_blank" rel="noopener noreferrer" className="text-voltage-blue underline">Meta for Developers</a></li>
                  <li>Configure Instagram Basic Display API</li>
                  <li>Add environment variables: INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET</li>
                  <li>Set the callback URL to: {window.location.origin}/api/auth/instagram/callback</li>
                  <li>Restart the application</li>
                </ol>
              </div>
              <div className="flex space-x-3">
                <Dialog open={setupWizardOpen} onOpenChange={setSetupWizardOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      className="bg-voltage-blue hover:bg-electric-violet text-white font-hero"
                    >
                      <Book className="h-4 w-4 mr-2" />
                      Step-by-Step Setup Wizard
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto bg-white">
                    <DialogHeader>
                      <DialogTitle className="font-hero text-2xl">Instagram OAuth Setup Wizard</DialogTitle>
                      <DialogDescription>
                        Follow this step-by-step guide to set up Instagram OAuth for your application.
                      </DialogDescription>
                    </DialogHeader>
                    
                    <Tabs value={currentStep.toString()} onValueChange={(value) => setCurrentStep(parseInt(value))}>
                      <TabsList className="grid w-full grid-cols-5">
                        <TabsTrigger value="0" className="text-xs">Meta App</TabsTrigger>
                        <TabsTrigger value="1" className="text-xs">Instagram API</TabsTrigger>
                        <TabsTrigger value="2" className="text-xs">Credentials</TabsTrigger>
                        <TabsTrigger value="3" className="text-xs">Environment</TabsTrigger>
                        <TabsTrigger value="4" className="text-xs">Test</TabsTrigger>
                      </TabsList>

                      {/* Step 1: Create Meta App */}
                      <TabsContent value="0" className="space-y-4 mt-6">
                        <div className="bg-gradient-to-r from-voltage-blue/10 to-electric-violet/10 p-6 rounded-2xl border-2 border-voltage-blue/20">
                          <h3 className="font-hero text-lg text-deep-space mb-3">Step 1: Create a Meta for Developers App</h3>
                          
                          <div className="space-y-4">
                            <div className="bg-white p-4 rounded-xl border-2 border-deep-space/10">
                              <p className="font-body text-deep-space/80 mb-3">
                                1. Visit Meta for Developers and create a new app:
                              </p>
                              <Button 
                                onClick={() => window.open('https://developers.facebook.com/apps/', '_blank')}
                                className="bg-voltage-blue hover:bg-electric-violet text-white w-full mb-3"
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Open Meta for Developers
                              </Button>
                              
                              <div className="bg-off-white p-4 rounded-lg border border-deep-space/20">
                                <p className="text-sm text-deep-space/70 mb-2">What to select:</p>
                                <ul className="list-disc list-inside space-y-1 text-sm text-deep-space/80">
                                  <li>Click "Create App"</li>
                                  <li>Select "Consumer" as app type</li>
                                  <li>Enter your app name (e.g., "HumanlySocial Instagram Integration")</li>
                                  <li>Enter your email address</li>
                                  <li>Skip business account for now</li>
                                  <li>Click "Create App"</li>
                                </ul>
                              </div>
                            </div>
                            
                            <Alert className="bg-juicy-orange/10 border-juicy-orange/30">
                              <AlertCircle className="h-4 w-4" />
                              <AlertDescription>
                                <strong>Important:</strong> You'll need a Facebook account to create the app. The app will be used only for Instagram API access.
                              </AlertDescription>
                            </Alert>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <Button onClick={() => setCurrentStep(1)} className="bg-voltage-blue">
                            Next: Configure Instagram API <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </div>
                      </TabsContent>

                      {/* Step 2: Configure Instagram Basic Display */}
                      <TabsContent value="1" className="space-y-4 mt-6">
                        <div className="bg-gradient-to-r from-bubblegum-pink/10 to-electric-violet/10 p-6 rounded-2xl border-2 border-bubblegum-pink/20">
                          <h3 className="font-hero text-lg text-deep-space mb-3">Step 2: Add Instagram Basic Display</h3>
                          
                          <div className="space-y-4">
                            <div className="bg-white p-4 rounded-xl border-2 border-deep-space/10">
                              <p className="font-body text-deep-space/80 mb-3">
                                In your Meta app dashboard:
                              </p>
                              
                              <div className="bg-off-white p-4 rounded-lg border border-deep-space/20 mb-4">
                                <p className="text-sm text-deep-space/70 mb-2">Steps:</p>
                                <ol className="list-decimal list-inside space-y-1 text-sm text-deep-space/80">
                                  <li>Scroll down to "Add products to your app"</li>
                                  <li>Find "Instagram Basic Display" and click "Set up"</li>
                                  <li>Click "Create New App" if prompted</li>
                                  <li>Go to Instagram Basic Display → Basic Display</li>
                                  <li>Click "Add or Remove Instagram Testers"</li>
                                  <li>Add your Instagram account as a tester</li>
                                </ol>
                              </div>

                              <Alert className="bg-electric-violet/10 border-electric-violet/30 mb-4">
                                <Settings className="h-4 w-4" />
                                <AlertDescription>
                                  <strong>Key Configuration:</strong> In the "Instagram Basic Display" settings, you need to add the OAuth Redirect URI.
                                </AlertDescription>
                              </Alert>

                              <div className="bg-juicy-orange/10 p-4 rounded-lg border border-juicy-orange/30">
                                <p className="text-sm text-deep-space/70 mb-2">OAuth Redirect URI:</p>
                                <div className="flex items-center space-x-2">
                                  <code className="flex-1 bg-white px-3 py-2 rounded border text-sm">
                                    {window.location.origin}/api/auth/instagram/callback
                                  </code>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => {
                                      navigator.clipboard.writeText(`${window.location.origin}/api/auth/instagram/callback`);
                                      toast({ title: "Copied!", description: "Callback URL copied to clipboard" });
                                    }}
                                  >
                                    <Copy className="h-4 w-4" />
                                  </Button>
                                </div>
                                <p className="text-xs text-deep-space/60 mt-2">
                                  Add this exact URL to your Instagram Basic Display settings under "OAuth Redirect URIs"
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-between">
                          <Button variant="outline" onClick={() => setCurrentStep(0)}>
                            Previous
                          </Button>
                          <Button onClick={() => setCurrentStep(2)} className="bg-bubblegum-pink">
                            Next: Get Credentials <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </div>
                      </TabsContent>

                      {/* Step 3: Get Credentials */}
                      <TabsContent value="2" className="space-y-4 mt-6">
                        <div className="bg-gradient-to-r from-juicy-orange/10 to-electric-violet/10 p-6 rounded-2xl border-2 border-juicy-orange/20">
                          <h3 className="font-hero text-lg text-deep-space mb-3">Step 3: Get Your App Credentials</h3>
                          
                          <div className="space-y-4">
                            <div className="bg-white p-4 rounded-xl border-2 border-deep-space/10">
                              <p className="font-body text-deep-space/80 mb-3">
                                Find your Instagram App ID and App Secret:
                              </p>
                              
                              <div className="bg-off-white p-4 rounded-lg border border-deep-space/20 mb-4">
                                <p className="text-sm text-deep-space/70 mb-2">Location in Meta dashboard:</p>
                                <ol className="list-decimal list-inside space-y-1 text-sm text-deep-space/80">
                                  <li>Go to Instagram Basic Display → Basic Display</li>
                                  <li>Find your "Instagram App ID" (this is your CLIENT_ID)</li>
                                  <li>Find your "Instagram App Secret" (this is your CLIENT_SECRET)</li>
                                  <li>Copy both values - you'll need them in the next step</li>
                                </ol>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-voltage-blue/10 p-4 rounded-lg border border-voltage-blue/30">
                                  <p className="text-sm font-semibold text-deep-space mb-2">Instagram App ID</p>
                                  <p className="text-xs text-deep-space/70">
                                    This will be your <code>INSTAGRAM_CLIENT_ID</code>
                                  </p>
                                  <p className="text-xs text-deep-space/60 mt-2">
                                    Usually a long number like: 1234567890123456
                                  </p>
                                </div>
                                <div className="bg-bubblegum-pink/10 p-4 rounded-lg border border-bubblegum-pink/30">
                                  <p className="text-sm font-semibold text-deep-space mb-2">Instagram App Secret</p>
                                  <p className="text-xs text-deep-space/70">
                                    This will be your <code>INSTAGRAM_CLIENT_SECRET</code>
                                  </p>
                                  <p className="text-xs text-deep-space/60 mt-2">
                                    A long string of letters and numbers
                                  </p>
                                </div>
                              </div>
                            </div>

                            <Alert className="bg-electric-violet/10 border-electric-violet/30">
                              <AlertCircle className="h-4 w-4" />
                              <AlertDescription>
                                <strong>Security:</strong> Never share your App Secret publicly. Keep it secure and only use it in your server environment.
                              </AlertDescription>
                            </Alert>
                          </div>
                        </div>

                        <div className="flex justify-between">
                          <Button variant="outline" onClick={() => setCurrentStep(1)}>
                            Previous
                          </Button>
                          <Button onClick={() => setCurrentStep(3)} className="bg-juicy-orange">
                            Next: Set Environment Variables <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </div>
                      </TabsContent>

                      {/* Step 4: Environment Variables */}
                      <TabsContent value="3" className="space-y-4 mt-6">
                        <div className="bg-gradient-to-r from-electric-violet/10 to-voltage-blue/10 p-6 rounded-2xl border-2 border-electric-violet/20">
                          <h3 className="font-hero text-lg text-deep-space mb-3">Step 4: Configure Environment Variables</h3>
                          
                          <div className="space-y-4">
                            <div className="bg-white p-4 rounded-xl border-2 border-deep-space/10">
                              <p className="font-body text-deep-space/80 mb-3">
                                Add these environment variables to your application:
                              </p>
                              
                              <div className="bg-deep-space p-4 rounded-lg mb-4">
                                <pre className="text-off-white text-sm">
{`INSTAGRAM_CLIENT_ID=your_instagram_app_id_here
INSTAGRAM_CLIENT_SECRET=your_instagram_app_secret_here
INSTAGRAM_CALLBACK_URL=${window.location.origin}/api/auth/instagram/callback`}
                                </pre>
                              </div>

                              <div className="bg-off-white p-4 rounded-lg border border-deep-space/20 mb-4">
                                <p className="text-sm text-deep-space/70 mb-2">In Replit:</p>
                                <ol className="list-decimal list-inside space-y-1 text-sm text-deep-space/80">
                                  <li>Open the "Secrets" tab (lock icon) in your Replit sidebar</li>
                                  <li>Add a new secret with key: <code>INSTAGRAM_CLIENT_ID</code></li>
                                  <li>Paste your Instagram App ID as the value</li>
                                  <li>Add another secret with key: <code>INSTAGRAM_CLIENT_SECRET</code></li>
                                  <li>Paste your Instagram App Secret as the value</li>
                                </ol>
                              </div>

                              <Alert className="bg-juicy-orange/10 border-juicy-orange/30">
                                <Settings className="h-4 w-4" />
                                <AlertDescription>
                                  <strong>Important:</strong> After adding the secrets, you need to restart your application for the changes to take effect.
                                </AlertDescription>
                              </Alert>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-between">
                          <Button variant="outline" onClick={() => setCurrentStep(2)}>
                            Previous
                          </Button>
                          <Button onClick={() => setCurrentStep(4)} className="bg-electric-violet">
                            Next: Test Connection <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </div>
                      </TabsContent>

                      {/* Step 5: Test */}
                      <TabsContent value="4" className="space-y-4 mt-6">
                        <div className="bg-gradient-to-r from-voltage-blue/10 to-bubblegum-pink/10 p-6 rounded-2xl border-2 border-voltage-blue/20">
                          <h3 className="font-hero text-lg text-deep-space mb-3">Step 5: Test Your Integration</h3>
                          
                          <div className="space-y-4">
                            <div className="bg-white p-4 rounded-xl border-2 border-deep-space/10">
                              <p className="font-body text-deep-space/80 mb-3">
                                Now let's test if everything is working:
                              </p>
                              
                              <div className="space-y-3">
                                <div className="bg-off-white p-4 rounded-lg border border-deep-space/20">
                                  <p className="text-sm text-deep-space/70 mb-2">Testing checklist:</p>
                                  <ol className="list-decimal list-inside space-y-1 text-sm text-deep-space/80">
                                    <li>Restart your application (stop and run again)</li>
                                    <li>Go back to the dashboard</li>
                                    <li>Click "Connect Instagram" button</li>
                                    <li>You should be redirected to Instagram login</li>
                                    <li>Log in with your Instagram account</li>
                                    <li>Grant permissions to your app</li>
                                    <li>You should be redirected back with success message</li>
                                  </ol>
                                </div>

                                <div className="bg-gradient-to-r from-voltage-blue/10 to-electric-violet/10 p-4 rounded-lg border border-voltage-blue/30">
                                  <p className="text-sm font-semibold text-deep-space mb-2">🎉 Success Indicators:</p>
                                  <ul className="list-disc list-inside space-y-1 text-xs text-deep-space/70">
                                    <li>No "Instagram OAuth not configured" message in console</li>
                                    <li>Connect Instagram button redirects to Instagram</li>
                                    <li>Successful authentication and callback</li>
                                    <li>Instagram analytics data starts appearing</li>
                                  </ul>
                                </div>

                                <Alert className="bg-electric-violet/10 border-electric-violet/30">
                                  <CheckCircle className="h-4 w-4" />
                                  <AlertDescription>
                                    <strong>Troubleshooting:</strong> If something doesn't work, double-check your environment variables and make sure your Instagram account is added as a tester in your Meta app.
                                  </AlertDescription>
                                </Alert>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-between">
                          <Button variant="outline" onClick={() => setCurrentStep(3)}>
                            Previous
                          </Button>
                          <Button 
                            onClick={() => {
                              setSetupWizardOpen(false);
                              toast({ 
                                title: "Setup Guide Complete!", 
                                description: "Follow the steps to set up Instagram OAuth integration." 
                              });
                            }} 
                            className="bg-gradient-primary text-white"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Complete Setup
                          </Button>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </DialogContent>
                </Dialog>
                <Button 
                  onClick={() => window.open('https://developers.facebook.com/docs/instagram-basic-display-api', '_blank')}
                  variant="outline"
                  className="border-2 border-voltage-blue text-voltage-blue hover:bg-voltage-blue hover:text-white"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Official Documentation
                </Button>
                <Button 
                  onClick={() => window.location.href = '/dashboard'}
                  className="bg-voltage-blue hover:bg-electric-violet text-white"
                >
                  Back to Dashboard
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Connected Accounts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeAccounts.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Instagram className="h-16 w-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No Instagram Accounts Connected
              </h3>
              <p className="text-gray-600 dark:text-gray-300 text-center mb-4">
                Connect your Instagram account to start posting and managing your content
              </p>
              <Button onClick={handleConnectInstagram} data-testid="button-connect-first-account">
                <Instagram className="h-4 w-4 mr-2" />
                Connect Instagram Account
              </Button>
            </CardContent>
          </Card>
        ) : (
          activeAccounts.map((account: InstagramAccount) => (
            <Card key={account.id} className="border-2 border-pink-200 dark:border-pink-800">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Instagram className="h-5 w-5 text-pink-500" />
                    @{account.username}
                  </div>
                  <Badge variant={account.isActive ? "default" : "secondary"}>
                    {account.isActive ? "Active" : "Inactive"}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Connected on {new Date(account.createdAt).toLocaleDateString()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Account linked</span>
                  </div>
                  {account.tokenExpiresAt && (
                    <div className="flex items-center gap-2 text-sm">
                      {new Date(account.tokenExpiresAt) > new Date() ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-yellow-500" />
                      )}
                      <span>
                        Token expires: {new Date(account.tokenExpiresAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => refreshTokenMutation.mutate(account.id)}
                  disabled={refreshTokenMutation.isPending}
                  data-testid={`button-refresh-token-${account.id}`}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Token
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedAccount(account);
                    setPostDialogOpen(true);
                  }}
                  data-testid={`button-post-${account.id}`}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Post
                </Button>
              </CardFooter>
            </Card>
          ))
        )}
      </div>

      {/* Recent Posts */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Recent Posts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentPosts.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Upload className="h-16 w-16 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  No Posts Yet
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-center">
                  Start posting to Instagram to see your content here
                </p>
              </CardContent>
            </Card>
          ) : (
            recentPosts.map((post: Post) => (
              <Card key={post.id} data-testid={`card-post-${post.id}`}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="truncate">{post.title || 'Instagram Post'}</span>
                    <Badge variant={
                      post.status === 'published' ? 'default' :
                      post.status === 'failed' ? 'destructive' :
                      'secondary'
                    }>
                      {post.status}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {post.publishedAt 
                      ? `Published ${new Date(post.publishedAt).toLocaleDateString()}`
                      : `Created ${new Date(post.createdAt).toLocaleDateString()}`
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {post.caption && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 mb-2">
                      {post.caption}
                    </p>
                  )}
                  {post.hashtags && post.hashtags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {post.hashtags.slice(0, 3).map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          #{tag}
                        </Badge>
                      ))}
                      {post.hashtags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{post.hashtags.length - 3} more
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  {post.igPostId && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(`https://instagram.com/p/${post.igPostId}`, '_blank')}
                      data-testid={`button-view-post-${post.id}`}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View on Instagram
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Post Dialog */}
      <Dialog open={postDialogOpen} onOpenChange={setPostDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Post to Instagram</DialogTitle>
            <DialogDescription>
              Upload an image and add a caption to post to @{selectedAccount?.username}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="image-upload">Image</Label>
              <Input
                id="image-upload"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                data-testid="input-image-upload"
              />
              {selectedFile && (
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                  Selected: {selectedFile.name}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="caption">Caption</Label>
              <Textarea
                id="caption"
                placeholder="Write your caption here..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={4}
                data-testid="textarea-caption"
              />
              <p className="text-xs text-gray-500 mt-1">
                {caption.length}/2200 characters
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setPostDialogOpen(false)}
              data-testid="button-cancel-post"
            >
              Cancel
            </Button>
            <Button 
              onClick={handlePost}
              disabled={!selectedFile || !caption.trim() || postToInstagramMutation.isPending}
              data-testid="button-submit-post"
            >
              {postToInstagramMutation.isPending ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Upload className="h-4 w-4 mr-2" />
              )}
              Post to Instagram
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}