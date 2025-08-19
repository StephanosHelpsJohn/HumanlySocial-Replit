import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Landing() {
  return (
    <div className="min-h-screen bg-off-white">
      {/* Header */}
      <header className="px-6 py-4 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-voltage-blue to-juicy-orange rounded-xl flex items-center justify-center">
              <i className="fas fa-share-alt text-white text-lg"></i>
            </div>
            <h1 className="text-2xl font-headline text-deep-space">HumanlySocial</h1>
          </div>
          <Button 
            onClick={() => window.location.href = '/api/login'} 
            className="bg-voltage-blue hover:bg-voltage-blue/90 font-body font-semibold rounded-xl px-6 py-3"
            data-testid="button-login"
          >
            You in?
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-20">
          <h1 className="text-7xl font-headline text-deep-space mb-8 leading-tight">
            Your new obsession has arrived.
          </h1>
          <p className="text-2xl font-body text-deep-space/80 mb-12 max-w-4xl mx-auto leading-relaxed">
            We're not just a platform; we're an invitation. HumanlySocial is your plus-one to a more vibrant marketing life, delivering the insights that make every campaign a little brighter.
          </p>
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            className="bg-juicy-orange hover:bg-juicy-orange/90 text-white font-headline text-2xl px-12 py-6 rounded-2xl shadow-2xl transform hover:scale-105 transition-all"
            data-testid="button-get-started"
          >
            JOIN THE CLUB
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden transform hover:scale-105 transition-all">
            <div className="bg-voltage-blue h-2"></div>
            <CardHeader className="p-8">
              <div className="w-16 h-16 bg-voltage-blue rounded-2xl flex items-center justify-center mb-6">
                <i className="fas fa-chart-line text-white text-2xl"></i>
              </div>
              <CardTitle className="font-headline text-2xl text-deep-space mb-4">Analytics that speak human</CardTitle>
              <CardDescription className="font-body text-lg text-deep-space/70 leading-relaxed">
                Low-key obsessed with data? Us too. Get instant insights that actually make sense, with AI explanations that feel like chatting with your smartest friend.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden transform hover:scale-105 transition-all">
            <div className="bg-juicy-orange h-2"></div>
            <CardHeader className="p-8">
              <div className="w-16 h-16 bg-juicy-orange rounded-2xl flex items-center justify-center mb-6">
                <i className="fas fa-calendar-alt text-white text-2xl"></i>
              </div>
              <CardTitle className="font-headline text-2xl text-deep-space mb-4">Content that converts</CardTitle>
              <CardDescription className="font-body text-lg text-deep-space/70 leading-relaxed">
                That Friday feeling just got an upgrade. AI-powered content strategies with optimal timing, killer captions, and hashtags that actually work.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden transform hover:scale-105 transition-all">
            <div className="bg-electric-violet h-2"></div>
            <CardHeader className="p-8">
              <div className="w-16 h-16 bg-electric-violet rounded-2xl flex items-center justify-center mb-6">
                <i className="fas fa-users text-white text-2xl"></i>
              </div>
              <CardTitle className="font-headline text-2xl text-deep-space mb-4">Creator connections</CardTitle>
              <CardDescription className="font-body text-lg text-deep-space/70 leading-relaxed">
                Don't be a stranger. Connect with amazing UGC creators who get your vibe. We're basically your wingman for brand collabs that actually convert.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Bold CTA Section */}
        <div className="text-center bg-gradient-to-r from-voltage-blue to-juicy-orange rounded-2xl p-16 shadow-2xl">
          <h2 className="text-5xl font-headline text-white mb-6">
            The vibe is HumanlySocial.
          </h2>
          <p className="text-xl font-body text-white/90 mb-12 max-w-2xl mx-auto">
            Spotted: You, looking amazing with our latest insights. Coincidence? We think not.
          </p>
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            className="bg-white text-voltage-blue hover:bg-gray-50 font-headline text-xl px-12 py-6 rounded-2xl shadow-lg transform hover:scale-105 transition-all"
            data-testid="button-join-now"
          >
            DON'T BE A STRANGER
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-deep-space text-white py-12 mt-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center space-x-3 mb-6">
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
