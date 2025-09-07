import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/hooks/use-language";
import { AdminProvider } from "@/hooks/use-admin";
import Header from "@/components/layout/header";
import Home from "@/pages/home";
import ReportIssue from "@/pages/report-issue";
import TrackComplaint from "@/pages/track-complaint";
import About from "@/pages/about";
import AdminLogin from "@/pages/admin-login";
import AdminDashboard from "@/pages/admin-dashboard";
import StaffManagement from "@/pages/staff-management";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      {/* Admin Routes */}
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/staff" component={StaffManagement} />
      
      {/* Public Routes */}
      <Route path="/" nest>
        <div className="min-h-screen bg-background">
          <Header />
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/report" component={ReportIssue} />
            <Route path="/track" component={TrackComplaint} />
            <Route path="/about" component={About} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AdminProvider>
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </LanguageProvider>
      </AdminProvider>
    </QueryClientProvider>
  );
}

export default App;
