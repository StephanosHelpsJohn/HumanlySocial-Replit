import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Landing() {
  return (
    <div className="min-h-screen bg-off-white">
      {/* Header */}
      <header className="px-6 py-6 bg-white border-b-4 border-deep-space">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-clash rounded-2xl flex items-center justify-center border-3 border-deep-space shadow-lg">
              <span className="text-white text-xl font-hero">HS</span>
            </div>
            <h1 className="text-3xl font-hero text-deep-space tracking-tight">HumanlySocial</h1>
          </div>
          <Button 
            onClick={() => window.location.href = '/api/login'} 
            className="bg-juicy-orange hover:bg-electric-violet text-white font-hero text-lg px-8 py-4 rounded-2xl border-3 border-deep-space shadow-lg hover:shadow-xl transition-all duration-300 hover:transform hover:-translate-y-1"
            data-testid="button-login"
          >
            YOU IN?
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-20">
          <div className="bg-animated-gradient p-8 rounded-3xl border-4 border-deep-space shadow-2xl mb-8">
            <h1 className="text-7xl font-hero text-white mb-6 text-outline">
              Your New Obsession
              <br />
              Has Arrived
            </h1>
            <p className="text-2xl font-body text-white font-medium mb-8 max-w-4xl mx-auto">
              We're not just a brand; we're an invitation. HumanlySocial is your plus-one to a more vibrant marketing life, 
              delivering the creator connections and AI insights that make every campaign a little brighter.
            </p>
            <Button 
              size="lg" 
              onClick={() => window.location.href = '/api/login'}
              className="bg-white text-deep-space hover:bg-bubblegum-pink hover:text-white font-hero text-2xl px-12 py-6 rounded-2xl border-4 border-deep-space shadow-xl hover:shadow-2xl transition-all duration-300 hover:transform hover:-translate-y-2"
              data-testid="button-get-started"
            >
              JOIN THE CLUB
            </Button>
          </div>
          
          <p className="text-lg font-body text-deep-space/80 font-medium">
            Don't be a stranger. Let's get this party started.
          </p>
        </div>

        {/* Features Grid with Humanly Social Vibes */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          <div className="card-humanly p-8 hover-bounce">
            <div className="w-16 h-16 bg-voltage-blue rounded-2xl flex items-center justify-center mb-6 border-3 border-deep-space">
              <i className="fas fa-chart-line text-white text-2xl"></i>
            </div>
            <h3 className="text-2xl font-hero text-deep-space mb-4">AI That Actually Gets It</h3>
            <p className="text-lg font-body text-deep-space/80 leading-relaxed">
              Skip the spreadsheets. Get instant Instagram insights in plain English that actually make sense. 
              No MBA required.
            </p>
          </div>

          <div className="card-humanly p-8 hover-bounce">
            <div className="w-16 h-16 bg-juicy-orange rounded-2xl flex items-center justify-center mb-6 border-3 border-deep-space">
              <i className="fas fa-calendar-alt text-white text-2xl"></i>
            </div>
            <h3 className="text-2xl font-hero text-deep-space mb-4">Content That Slaps</h3>
            <p className="text-lg font-body text-deep-space/80 leading-relaxed">
              AI-generated content calendars with posting times that hit different. Plus captions that don't sound like robots wrote them.
            </p>
          </div>

          <div className="card-humanly p-8 hover-bounce">
            <div className="w-16 h-16 bg-electric-violet rounded-2xl flex items-center justify-center mb-6 border-3 border-deep-space">
              <i className="fas fa-users text-white text-2xl"></i>
            </div>
            <h3 className="text-2xl font-hero text-deep-space mb-4">Creator Squad Goals</h3>
            <p className="text-lg font-body text-deep-space/80 leading-relaxed">
              Connect with UGC creators who actually understand the assignment. 
              No awkward DMs or ghosting here.
            </p>
          </div>

          <div className="card-humanly p-8 hover-bounce">
            <div className="w-16 h-16 bg-bubblegum-pink rounded-2xl flex items-center justify-center mb-6 border-3 border-deep-space">
              <i className="fas fa-images text-white text-2xl"></i>
            </div>
            <h3 className="text-2xl font-hero text-deep-space mb-4">Media Library That Vibes</h3>
            <p className="text-lg font-body text-deep-space/80 leading-relaxed">
              Store all your visual assets in one place that doesn't make you want to cry. 
              Organized chaos, but make it chic.
            </p>
          </div>

          <div className="card-humanly p-8 hover-bounce">
            <div className="w-16 h-16 bg-voltage-blue rounded-2xl flex items-center justify-center mb-6 border-3 border-deep-space">
              <i className="fas fa-comments text-white text-2xl"></i>
            </div>
            <h3 className="text-2xl font-hero text-deep-space mb-4">Chat Without The Drama</h3>
            <p className="text-lg font-body text-deep-space/80 leading-relaxed">
              Real-time messaging for brand-creator collaborations. 
              All the good vibes, none of the confusion.
            </p>
          </div>

          <div className="card-humanly p-8 hover-bounce">
            <div className="w-16 h-16 bg-juicy-orange rounded-2xl flex items-center justify-center mb-6 border-3 border-deep-space">
              <i className="fas fa-building text-white text-2xl"></i>
            </div>
            <h3 className="text-2xl font-hero text-deep-space mb-4">Multi-Org Magic</h3>
            <p className="text-lg font-body text-deep-space/80 leading-relaxed">
              Manage multiple brands like the boss you are. 
              Switch between organizations faster than your mood changes.
            </p>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-secondary p-12 rounded-3xl border-4 border-deep-space shadow-2xl text-center">
          <h2 className="text-5xl font-hero text-white mb-6 text-outline">
            Ready to Level Up?
          </h2>
          <p className="text-xl font-body text-white mb-8 max-w-2xl mx-auto font-medium">
            That Friday feeling just got an upgrade with HumanlySocial. 
            Low-key obsessed is our default setting. Get into it.
          </p>
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            className="bg-white text-deep-space hover:bg-electric-violet hover:text-white font-hero text-2xl px-12 py-6 rounded-2xl border-4 border-deep-space shadow-xl hover:shadow-2xl transition-all duration-300 hover:transform hover:-translate-y-2"
            data-testid="button-final-cta"
          >
            LET'S GOOO
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-deep-space text-white py-12 mt-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center space-x-4 mb-6">
            <div className="w-10 h-10 bg-gradient-clash rounded-xl flex items-center justify-center border-2 border-white">
              <span className="text-white text-lg font-hero">HS</span>
            </div>
            <h3 className="text-2xl font-hero">HumanlySocial</h3>
          </div>
          <p className="font-body text-lg opacity-80 mb-4">
            The vibe is HumanlySocial. Welcome to the club.
          </p>
          <p className="font-body text-sm opacity-60">
            © 2025 HumanlySocial. All rights reserved. Stay fabulous.
          </p>
        </div>
      </footer>
    </div>
  );
}