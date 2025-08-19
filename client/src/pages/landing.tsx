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
        <div className="bg-gradient-to-r from-voltage-blue to-electric-violet rounded-3xl px-16 py-20 text-center mb-20">
          <h1 className="text-8xl font-headline text-white mb-8 leading-tight font-bold">
            Grant Funding? You In?
          </h1>
          <p className="text-xl font-body text-white/90 mb-12 max-w-4xl mx-auto leading-relaxed">
            Your plus-one to finding the right cash for your woman-owned tech startup in Austin. No gatekeepers, just good vibes.
          </p>
        </div>

        {/* Find Your Funding Section */}
        <div className="bg-white rounded-3xl p-12 shadow-xl mb-20">
          <h2 className="text-4xl font-headline text-electric-violet mb-8 font-bold">
            Find Your Funding
          </h2>
          <p className="text-lg font-body text-deep-space/70 mb-10 max-w-4xl">
            Use these filters to discover the grant opportunities that best fit your new company's stage, focus, and location. Everything updates in real-time. Let's get this bread.
          </p>
          
          {/* Filter Section */}
          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-body font-semibold text-deep-space mb-4">Application Tier <span className="text-sm text-deep-space/60 font-normal">(Effort vs. Reward)</span></h3>
              <div className="flex flex-wrap gap-4">
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  Tier 1: Startup-Friendly
                </Button>
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  Tier 2: Mission-Aligned
                </Button>
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  Tier 3: Federal R&D
                </Button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-body font-semibold text-deep-space mb-4">Key Criteria</h3>
              <div className="flex flex-wrap gap-4">
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  🚀 Startup-Friendly
                </Button>
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  📱 Tech Focus
                </Button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-body font-semibold text-deep-space mb-4">Geographic Scope</h3>
              <div className="flex flex-wrap gap-4">
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  National
                </Button>
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  Texas
                </Button>
                <Button variant="outline" className="rounded-full px-6 py-3 border-2 border-deep-space text-deep-space font-body">
                  International
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* The Goods - Grant Results */}
        <div className="mb-12">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-4xl font-headline text-deep-space font-bold">The Goods</h2>
            <div className="bg-bubblegum-pink text-white px-6 py-2 rounded-full font-body font-semibold">
              11 Results
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {/* Grant Card 1 */}
          <Card className="border-4 border-deep-space rounded-2xl overflow-hidden bg-white shadow-lg">
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-voltage-blue text-white px-3 py-1 rounded font-body font-semibold text-sm">
                  Tier 1
                </div>
                <div className="text-sm font-body text-deep-space/60">
                  National
                </div>
              </div>
              <CardTitle className="font-headline text-3xl text-deep-space mb-4 font-bold">
                Amber Grant
              </CardTitle>
              <p className="text-sm font-body text-deep-space/60 mb-4">
                by WomensNet
              </p>
              <div className="text-2xl font-headline text-electric-violet font-bold mb-6">
                $10,000 - $35,000
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  🚀 Startup-Friendly
                </span>
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  📱 Tech Focus
                </span>
              </div>
              <Button className="w-full bg-juicy-orange hover:bg-juicy-orange/90 text-white font-body font-semibold py-3 rounded-xl">
                Get the Deets
              </Button>
            </CardHeader>
          </Card>

          {/* Grant Card 2 */}
          <Card className="border-4 border-deep-space rounded-2xl overflow-hidden bg-white shadow-lg">
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-bubblegum-pink text-white px-3 py-1 rounded font-body font-semibold text-sm">
                  Tier 3
                </div>
                <div className="text-sm font-body text-deep-space/60">
                  National
                </div>
              </div>
              <CardTitle className="font-headline text-3xl text-deep-space mb-4 font-bold">
                SBIR/STTR Programs
              </CardTitle>
              <p className="text-sm font-body text-deep-space/60 mb-4">
                by U.S. Federal Agencies
              </p>
              <div className="text-2xl font-headline text-electric-violet font-bold mb-6">
                $150,000 - $1,000,000
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  🚀 Startup-Friendly
                </span>
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  📱 Tech Focus
                </span>
              </div>
              <Button className="w-full bg-juicy-orange hover:bg-juicy-orange/90 text-white font-body font-semibold py-3 rounded-xl">
                Get the Deets
              </Button>
            </CardHeader>
          </Card>

          {/* Grant Card 3 */}
          <Card className="border-4 border-deep-space rounded-2xl overflow-hidden bg-white shadow-lg">
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-voltage-blue text-white px-3 py-1 rounded font-body font-semibold text-sm">
                  Tier 1
                </div>
                <div className="text-sm font-body text-deep-space/60">
                  State
                </div>
              </div>
              <CardTitle className="font-headline text-3xl text-deep-space mb-4 font-bold">
                StartHER Grant
              </CardTitle>
              <p className="text-sm font-body text-deep-space/60 mb-4">
                by Center for Women Entrepreneurs (TWU)
              </p>
              <div className="text-2xl font-headline text-electric-violet font-bold mb-6">
                $5,000 - $5,000
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  🚀 Startup-Friendly
                </span>
              </div>
              <Button className="w-full bg-juicy-orange hover:bg-juicy-orange/90 text-white font-body font-semibold py-3 rounded-xl">
                Get the Deets
              </Button>
            </CardHeader>
          </Card>
        </div>

        {/* More Grant Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {/* Grant Card 4 */}
          <Card className="border-4 border-deep-space rounded-2xl overflow-hidden bg-white shadow-lg">
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-juicy-orange text-white px-3 py-1 rounded font-body font-semibold text-sm">
                  Tier 2
                </div>
                <div className="text-sm font-body text-deep-space/60">
                  International
                </div>
              </div>
              <CardTitle className="font-headline text-3xl text-deep-space mb-4 font-bold">
                Cartier Women's Initiative
              </CardTitle>
              <p className="text-sm font-body text-deep-space/60 mb-4">
                by Cartier
              </p>
              <div className="text-2xl font-headline text-electric-violet font-bold mb-6">
                $30,000 - $100,000
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  📱 Tech Focus
                </span>
              </div>
              <Button className="w-full bg-juicy-orange hover:bg-juicy-orange/90 text-white font-body font-semibold py-3 rounded-xl">
                Get the Deets
              </Button>
            </CardHeader>
          </Card>

          {/* Grant Card 5 */}
          <Card className="border-4 border-deep-space rounded-2xl overflow-hidden bg-white shadow-lg">
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-juicy-orange text-white px-3 py-1 rounded font-body font-semibold text-sm">
                  Tier 2
                </div>
                <div className="text-sm font-body text-deep-space/60">
                  National
                </div>
              </div>
              <CardTitle className="font-headline text-3xl text-deep-space mb-4 font-bold">
                She's Connected by AT&T
              </CardTitle>
              <p className="text-sm font-body text-deep-space/60 mb-4">
                by AT&T
              </p>
              <div className="text-2xl font-headline text-electric-violet font-bold mb-6">
                $50,000 - $50,000
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  🚀 Startup-Friendly
                </span>
              </div>
              <Button className="w-full bg-juicy-orange hover:bg-juicy-orange/90 text-white font-body font-semibold py-3 rounded-xl">
                Get the Deets
              </Button>
            </CardHeader>
          </Card>

          {/* Grant Card 6 */}
          <Card className="border-4 border-deep-space rounded-2xl overflow-hidden bg-white shadow-lg">
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-voltage-blue text-white px-3 py-1 rounded font-body font-semibold text-sm">
                  Tier 1
                </div>
                <div className="text-sm font-body text-deep-space/60">
                  National
                </div>
              </div>
              <CardTitle className="font-headline text-3xl text-deep-space mb-4 font-bold">
                IFundWomen Universal Database
              </CardTitle>
              <p className="text-sm font-body text-deep-space/60 mb-4">
                by IFundWomen
              </p>
              <div className="text-2xl font-headline text-electric-violet font-bold mb-6">
                $5,000 - $100,000
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  🚀 Startup-Friendly
                </span>
                <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-body">
                  📱 Tech Focus
                </span>
              </div>
              <Button className="w-full bg-juicy-orange hover:bg-juicy-orange/90 text-white font-body font-semibold py-3 rounded-xl">
                Get the Deets
              </Button>
            </CardHeader>
          </Card>
        </div>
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
