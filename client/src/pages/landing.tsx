import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100">
      {/* Header */}
      <header className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-center">
              <i className="fas fa-share-alt text-white text-sm"></i>
            </div>
            <h1 className="text-xl font-bold text-neutral-800">HumanlySocial</h1>
          </div>
          <Button 
            onClick={() => window.location.href = '/api/login'} 
            className="bg-primary hover:bg-primary/90"
            data-testid="button-login"
          >
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-neutral-800 mb-6">
            All-in-One Marketing & Content Management Platform
          </h1>
          <p className="text-xl text-neutral-600 mb-8 max-w-3xl mx-auto">
            Streamline your Instagram marketing, connect with UGC creators, and leverage AI-powered analytics to grow your brand.
          </p>
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-lg px-8 py-3"
            data-testid="button-get-started"
          >
            Get Started Free
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-chart-line text-primary text-xl"></i>
              </div>
              <CardTitle>AI-Powered Analytics</CardTitle>
              <CardDescription>
                Get instant insights into your Instagram performance with plain-language explanations and actionable recommendations.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-calendar-alt text-secondary text-xl"></i>
              </div>
              <CardTitle>Content Strategy</CardTitle>
              <CardDescription>
                AI-generated content calendars with optimal posting times, captions, and hashtag recommendations.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-users text-accent text-xl"></i>
              </div>
              <CardTitle>Creator Network</CardTitle>
              <CardDescription>
                Find and collaborate with UGC creators in your area using our location-based creator finder.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="w-12 h-12 bg-amber-500/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-comments text-amber-500 text-xl"></i>
              </div>
              <CardTitle>In-App Messaging</CardTitle>
              <CardDescription>
                Communicate directly with creators and team members through our integrated chat system.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="w-12 h-12 bg-rose-500/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fab fa-instagram text-rose-500 text-xl"></i>
              </div>
              <CardTitle>Instagram Integration</CardTitle>
              <CardDescription>
                Schedule and publish content directly to Instagram with automated posting and performance tracking.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="w-12 h-12 bg-emerald-500/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-images text-emerald-500 text-xl"></i>
              </div>
              <CardTitle>Media Management</CardTitle>
              <CardDescription>
                Organize and manage your brand assets with secure cloud storage and easy sharing capabilities.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center bg-white rounded-2xl p-12 shadow-lg">
          <h2 className="text-3xl font-bold text-neutral-800 mb-4">
            Ready to Transform Your Marketing?
          </h2>
          <p className="text-lg text-neutral-600 mb-8">
            Join thousands of brands already using HumanlySocial to scale their content marketing.
          </p>
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-lg px-8 py-3"
            data-testid="button-join-now"
          >
            Start Your Free Trial
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-neutral-800 text-white py-8 mt-16">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-6 h-6 bg-gradient-to-r from-primary to-secondary rounded-md flex items-center justify-center">
              <i className="fas fa-share-alt text-white text-xs"></i>
            </div>
            <span className="font-semibold">HumanlySocial</span>
          </div>
          <p className="text-neutral-400">
            © 2024 HumanlySocial. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
