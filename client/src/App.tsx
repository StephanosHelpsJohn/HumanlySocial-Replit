import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { queryClient } from "./lib/queryClient";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Creators from "@/pages/creators";
import Messages from "@/pages/messages";
import Media from "@/pages/media";
import Admin from "@/pages/admin";
import Instagram from "@/pages/instagram";
import InstagramConnected from "@/pages/instagram-connected";
import ContentCatalog from "@/pages/content-catalog";
import NotFound from "@/pages/not-found";
import Layout from "@/components/Layout";
import { StyleDemoPage } from "@/pages/style-demo";
import ContentStrategyPage from "@/pages/content-strategy";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <Layout>
          <Route path="/" component={Dashboard} />
          <Route path="/creators" component={Creators} />
          <Route path="/messages" component={Messages} />
          <Route path="/media" component={Media} />
          <Route path="/content-catalog" component={ContentCatalog} />
          <Route path="/instagram" component={Instagram} />
          <Route path="/admin" component={Admin} />
          <Route path="/content-strategy" component={ContentStrategyPage} />
          <Route path="/style-demo" component={StyleDemoPage} />
        </Layout>
      )}
      <Route path="/instagram-connected" component={InstagramConnected} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
