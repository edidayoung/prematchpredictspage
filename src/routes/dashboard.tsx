import { createFileRoute, Outlet, useNavigate, useLocation, redirect } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { getCurrentUser, signOut, isSessionExpired, updateLastActivity } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { LayoutDashboard, Shield, LogOut, Menu, X, TrendingUp, Moon, Sun, User, HelpCircle, Loader2, Crown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { HowToMakeMoneyModal } from "@/components/how-to-make-money-modal";
import { LocationTimeBadge } from "@/components/site/location-time-badge";
import { useSubscription } from "@/lib/hooks/useSubscription";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: 'Dashboard | PrematchPredicts — Your Predictions Hub' },
      { name: 'description', content: 'Access your PrematchPredicts dashboard. View today\'s predictions, track your performance, manage subscriptions, and use the Edidangle bankroll tracker.' },
      { property: 'og:title', content: 'Dashboard | PrematchPredicts' },
      { property: 'og:description', content: 'Your personalized sports prediction dashboard with AI-powered insights.' },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: 'https://prematchpredicts.com/dashboard' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex, nofollow' }, // Dashboard should not be indexed
    ],
    links: [
      { rel: 'canonical', href: 'https://prematchpredicts.com/dashboard' },
    ],
  }),
  component: DashboardLayout,
  // Keep layout data cached
  staleTime: Infinity,
  gcTime: Infinity,
});

function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { status } = useSubscription();
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  
  // Check auth on mount and check for inactivity
  useEffect(() => {
    async function checkAuth() {
      try {
        // Check if session expired due to inactivity
        if (isSessionExpired()) {
          // Show toast notification with red background
          toast.error("Session Expired", {
            description: "Please login again",
            duration: 3000,
            style: {
              background: '#ef4444',
              color: '#ffffff',
              border: 'none',
              fontSize: '18px',
              fontWeight: '900',
            },
            className: '[&_[data-description]]:!text-white [&_[data-description]]:!opacity-100',
          });
          
          // Wait 3 seconds then redirect
          setTimeout(async () => {
            await signOut();
            navigate({ to: "/login" });
          }, 3000);
          return;
        }

        const user = await getCurrentUser();
        if (!user) {
          navigate({ to: "/login" });
          return;
        }
        
        // Update activity on load
        updateLastActivity();
        
        // Fetch username from user_profiles table
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("username")
          .eq("id", user.id)
          .single();
        
        // Fallback to email prefix if profile doesn't exist
        const displayUsername = profile?.username || user.email?.split('@')[0] || 'user';
        setUsername(displayUsername);

        // Check if user has seen the guide - only show ONCE EVER for new accounts
        const hasSeenGuide = localStorage.getItem('hasSeenMoneyGuide');
        if (!hasSeenGuide) {
          // Only show for brand new accounts
          setTimeout(() => {
            setShowHelpModal(true);
          }, 500);
        }
      } catch (error) {
        console.error("Auth check error:", error);
        navigate({ to: "/login" });
      } finally {
        setIsAuthChecking(false);
      }
    }

    checkAuth();
  }, [navigate]);

  // Track user activity (mouse movement, clicks, keyboard)
  useEffect(() => {
    const handleActivity = () => {
      updateLastActivity();
    };

    // Update activity on any user interaction
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('mousedown', handleActivity);
    window.addEventListener('keypress', handleActivity);
    window.addEventListener('scroll', handleActivity);
    window.addEventListener('touchstart', handleActivity);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('mousedown', handleActivity);
      window.removeEventListener('keypress', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
    };
  }, []);

  // Check for inactivity every minute
  useEffect(() => {
    const interval = setInterval(async () => {
      if (isSessionExpired()) {
        // Show toast notification with red background
        toast.error("Session Expired", {
          description: "Please login again",
          duration: 3000,
          style: {
            background: '#ef4444',
            color: '#ffffff',
            border: 'none',
            fontSize: '18px',
            fontWeight: '900',
          },
          className: '[&_[data-description]]:!text-white [&_[data-description]]:!opacity-100',
        });
        
        // Wait 3 seconds then redirect
        setTimeout(async () => {
          await signOut();
          navigate({ to: "/login" });
        }, 3000);
      }
    }, 60 * 1000); // Check every minute

    return () => clearInterval(interval);
  }, [navigate]);

  // Check if mobile - only runs once on mount
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
      setSidebarOpen(window.innerWidth >= 1024);
    };
    
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Auto-close sidebar on mobile when route changes
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [location.pathname, isMobile]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await signOut();
    setShowLogoutDialog(false);
    navigate({ to: "/" });
  };

  const tabs = [
    { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
    { name: "Edidangle", path: "/dashboard/edidangle", icon: Shield },
    { name: "Results", path: "/dashboard/results", icon: TrendingUp },
    { name: "Profile", path: "/dashboard/profile", icon: User },
    { name: "Subscription", path: "/dashboard/subscription", icon: Crown },
  ];

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard" || location.pathname === "/dashboard/";
    }
    return location.pathname.startsWith(path);
  };

  // Show loading while checking auth
  if (isAuthChecking) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:relative lg:translate-x-0`}
      >
        <div className="flex h-full flex-col overflow-hidden">
          {/* Header with logo */}
          <div className="flex h-20 shrink-0 items-center border-b border-border px-6">
            <div className="flex-1 flex justify-start">
              <img src="/Logo.png" alt="PrematchPredicts" className="h-14 w-auto" />
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 overflow-y-auto p-4">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = isActive(tab.path);

              return (
                <button
                  key={tab.path}
                  onClick={() => navigate({ to: tab.path })}
                  className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {/* Green Indicator Bar - Only when active */}
                  {active && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-full" />
                  )}
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 text-left">{tab.name}</span>
                </button>
              );
            })}
          </nav>

          {/* User Section */}
          <div className="shrink-0 border-t border-border p-4">
            <div className="mb-2.5 rounded-lg bg-secondary/40 px-3 py-2.5">
              <p className="text-[11px] font-medium text-muted-foreground">Logged in as</p>
              <div className="mt-0.5 flex items-center gap-2">
                <p className="text-sm font-semibold text-foreground">@{username}</p>
                {status === "active" && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 text-[10px] font-bold text-white shadow-lg shadow-cyan-500/50">
                    <Crown className="h-3 w-3" />
                    PRO
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Button
                onClick={() => setShowHelpModal(true)}
                variant="outline"
                size="sm"
                className="w-full justify-start gap-2 border-border hover:bg-primary/10 hover:text-primary"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span className="text-sm">Help Me</span>
              </Button>
              <Button
                onClick={() => setShowLogoutDialog(true)}
                variant="outline"
                size="sm"
                className="w-full justify-start gap-2 border-border hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="text-sm">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile header with hamburger */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5 lg:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-secondary flex-shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <img src="/Logo.png" alt="PrematchPredicts" className="h-12 w-auto flex-shrink-0" />
          </div>
          <LocationTimeBadge />
        </div>

        {/* Page content - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </main>

      {/* Logout Confirmation Dialog */}
      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Logout</DialogTitle>
            <DialogDescription>
              Are you sure you want to log out? You'll need to sign in again to access your dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 justify-end mt-4">
            <Button
              variant="outline"
              onClick={() => setShowLogoutDialog(false)}
              disabled={isLoggingOut}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Logging out...
                </>
              ) : (
                "Yes, Logout"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* How to Make Money Modal */}
      <HowToMakeMoneyModal 
        open={showHelpModal} 
        onOpenChange={setShowHelpModal}
      />
    </div>
  );
}
