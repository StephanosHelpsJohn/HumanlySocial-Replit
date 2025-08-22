import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertCircle, CheckCircle, Instagram, Plus, RefreshCw, Upload, ExternalLink, Settings } from "lucide-react";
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
    onError: (error: any) => {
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
                <Button 
                  onClick={() => window.open('https://developers.facebook.com/docs/instagram-basic-display-api', '_blank')}
                  variant="outline"
                  className="border-2 border-voltage-blue text-voltage-blue hover:bg-voltage-blue hover:text-white"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Setup Guide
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