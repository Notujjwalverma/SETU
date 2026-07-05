import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/hooks/use-language";
import { AdminProvider } from "@/hooks/use-admin";
import Sidebar from "@/components/layout/sidebar";
import Footer from "@/components/layout/footer";
import Home from "@/pages/home";
import ReportIssue from "@/pages/report-issue";
import TrackComplaint from "@/pages/track-complaint";
import About from "@/pages/about";
import AdminLogin from "@/pages/admin-login";
import AdminDashboard from "@/pages/admin-dashboard";
import StaffManagement from "@/pages/staff-management";
import AIManagement from "@/pages/ai-management";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      {/* Admin Routes - No sidebar */}
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/staff" component={StaffManagement} />
      <Route path="/admin/ai" component={AIManagement} />
      
      {/* Public Routes - With sidebar and footer */}
      <Route path="/" nest>
        <div className="min-h-screen bg-background">
          <Sidebar />
          
          {/* Main Content Area - Adjusted for sidebar */}
          <div className="md:ml-16 lg:ml-72 transition-all duration-300">
            <main>
              <Switch>
                <Route path="/" component={Home} />
                <Route path="/report" component={ReportIssue} />
                <Route path="/track" component={TrackComplaint} />
                <Route path="/about" component={About} />
                <Route component={NotFound} />
              </Switch>
            </main>
            
            {/* Footer */}
            <Footer />
          </div>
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
