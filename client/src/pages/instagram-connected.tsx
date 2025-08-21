import { useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, AlertCircle, Instagram } from "lucide-react";

export default function InstagramConnectedPage() {
  const [, setLocation] = useLocation();
  
  useEffect(() => {
    // Auto-redirect after 5 seconds
    const timer = setTimeout(() => {
      setLocation('/instagram');
    }, 5000);
    
    return () => clearTimeout(timer);
  }, [setLocation]);

  // Parse URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const success = urlParams.get('success') === 'true';
  const username = urlParams.get('username');
  const error = urlParams.get('error');

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {success ? (
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
                <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
            ) : (
              <div className="p-3 bg-red-100 dark:bg-red-900 rounded-full">
                <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
            )}
          </div>
          <CardTitle className="flex items-center justify-center gap-2">
            <Instagram className="h-6 w-6 text-pink-500" />
            {success ? 'Instagram Connected!' : 'Connection Failed'}
          </CardTitle>
          <CardDescription>
            {success && username && `Successfully connected @${username}`}
            {success && !username && 'Your Instagram account has been connected successfully'}
            {!success && error === 'failed' && 'Failed to connect your Instagram account'}
            {!success && error === 'server_error' && 'A server error occurred during connection'}
            {!success && !error && 'Something went wrong during the connection process'}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          {success ? (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                You can now post content to Instagram directly from your dashboard.
              </p>
              <p className="text-xs text-gray-500">
                Redirecting to Instagram management in 5 seconds...
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Please try connecting your Instagram account again.
              </p>
              <p className="text-xs text-gray-500">
                Make sure you grant all required permissions.
              </p>
            </div>
          )}
          
          <div className="flex gap-2 justify-center">
            <Button
              variant="outline"
              onClick={() => setLocation('/dashboard')}
              data-testid="button-dashboard"
            >
              Go to Dashboard
            </Button>
            <Button
              onClick={() => setLocation('/instagram')}
              data-testid="button-instagram"
            >
              <Instagram className="h-4 w-4 mr-2" />
              Instagram Management
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}