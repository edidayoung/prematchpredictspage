import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect } from "react";
import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Target, TrendingUp, Wallet, Activity, DollarSign, Shield, Lock, ArrowRight, Crown } from "lucide-react";
import { LocationTimeBadge } from "@/components/site/location-time-badge";
import { ShufflingStatCard } from "@/components/ui/shuffling-stat-card";
import { PageLoader } from "@/components/ui/page-loader";
import { useSubscription, hasActiveSubscription } from "@/lib/hooks/useSubscription";
import { useNavigate } from "@tanstack/react-router";

// Base prices in USD (same as subscription page)
const BASE_PRICES = {
  two_week: 2.59,
};

// Default fallback rate
const fallbackRate = 1630;

// Fetch live exchange rate
async function fetchExchangeRate(): Promise<number> {
  try {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    if (!response.ok) throw new Error('Failed to fetch rates');
    const data = await response.json();
    return data.rates.NGN;
  } catch (error) {
    console.warn('[PRICING] Using fallback rate:', error);
    return fallbackRate;
  }
}

// Pricing display component
function PricingText() {
  const [price, setPrice] = React.useState(Math.round(BASE_PRICES.two_week * fallbackRate));

  React.useEffect(() => {
    fetchExchangeRate().then(rate => {
      setPrice(Math.round(BASE_PRICES.two_week * rate));
    });
  }, []);

  return (
    <p className="text-sm text-muted-foreground font-medium">
      Starting from <span className="text-primary font-bold">₦{price.toLocaleString()}</span> for 2 weeks
    </p>
  );
}

export const Route = createFileRoute("/dashboard/")({
  component: DashboardPage,
  pendingComponent: () => (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <PageLoader fullScreen={false} />
    </div>
  ),
  // Keep data cached to prevent refetching on navigation
  staleTime: 30000, // 30 seconds
  gcTime: 5 * 60 * 1000, // 5 minutes
});

interface DailyPick {
  id: string;
  pick_date: string;
  home_team: string;
  away_team: string;
  sport_key: string;
  sport_title: string;
  selection: string;
  line: number | null;
  odds: number;
  confidence: number;
  commence_time: string;
  status: string | null;
}

interface PlatformStats {
  totalPredictions: number;
  wins: number;
  losses: number;
  voids: number;
  winRate: number;
  roi: number;
}

interface UserStats {
  totalBets: number;
  wins: number;
  losses: number;
  voids: number;
  winRate: number;
  roi: number;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function DashboardPage() {
  const navigate = useNavigate();
  const { status, isLoading: subscriptionLoading } = useSubscription();
  const [username, setUsername] = useState("");
  const [todaysPick, setTodaysPick] = useState<DailyPick | null>(null);
  const [platformStats, setPlatformStats] = useState<PlatformStats>({
    totalPredictions: 0,
    wins: 0,
    losses: 0,
    voids: 0,
    winRate: 0,
    roi: 0,
  });
  const [userStats, setUserStats] = useState<UserStats>({
    totalBets: 0,
    wins: 0,
    losses: 0,
    voids: 0,
    winRate: 0,
    roi: 0,
  });
  const [userTotalProfit, setUserTotalProfit] = useState(0);
  const [userTrackerCount, setUserTrackerCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setIsLoading(true);
        
        // Get user
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        
        if (!currentUser) {
          window.location.href = "/";
          return;
        }

        // Fetch username from user_profiles table
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("username")
          .eq("id", currentUser.id)
          .single();
        
        // Fallback to email prefix if profile doesn't exist
        const displayUsername = profile?.username || currentUser.email?.split('@')[0] || 'user';
        setUsername(displayUsername);

        // Fetch all data in parallel
        const [pickResponse, allPicksResponse, trackersResponse] = await Promise.all([
          // Get today's pick
          supabase
            .from("daily_picks")
            .select("*")
            .eq("pick_date", new Date().toISOString().split("T")[0])
            .single(),
          
          // Get platform stats
          supabase
            .from("daily_picks")
            .select("status, profit, stake"),
          
          // Get user's trackers
          supabase
            .from("edidangle_trackers")
            .select("total_profit, starting_bankroll, total_bets, wins, losses, voids")
            .eq("user_id", currentUser.id),
        ]);

        // Set today's pick
        if (pickResponse.data) {
          setTodaysPick(pickResponse.data);
        }

        // Calculate platform stats
        const settled = allPicksResponse.data?.filter(p => p.status && p.status !== 'pending') || [];
        const wins = settled.filter(p => p.status === 'won').length;
        const losses = settled.filter(p => p.status === 'lost').length;
        const voids = settled.filter(p => p.status === 'void' || p.status === 'push').length;
        const totalProfit = settled.reduce((sum, p) => sum + (p.profit || 0), 0);
        const totalStaked = settled.reduce((sum, p) => sum + (p.stake || 0), 0);

        setPlatformStats({
          totalPredictions: settled.length,
          wins,
          losses,
          voids,
          winRate: settled.length > 0 ? (wins / (wins + losses)) * 100 : 0,
          roi: totalStaked > 0 ? (totalProfit / totalStaked) * 100 : 0,
        });

        // Calculate user stats
        const trackers = trackersResponse.data;
        if (trackers && trackers.length > 0) {
          const totalProfit = trackers.reduce((sum, t) => sum + (t.total_profit || 0), 0);
          const totalBankroll = trackers.reduce((sum, t) => sum + (t.starting_bankroll || 0), 0);
          const totalBets = trackers.reduce((sum, t) => sum + (t.total_bets || 0), 0);
          const totalWins = trackers.reduce((sum, t) => sum + (t.wins || 0), 0);
          const totalLosses = trackers.reduce((sum, t) => sum + (t.losses || 0), 0);
          const totalVoids = trackers.reduce((sum, t) => sum + (t.voids || 0), 0);
          
          const userWinRate = totalWins + totalLosses > 0 
            ? (totalWins / (totalWins + totalLosses)) * 100 
            : 0;
          
          const userROI = totalBankroll > 0 
            ? (totalProfit / totalBankroll) * 100 
            : 0;

          setUserStats({
            totalBets,
            wins: totalWins,
            losses: totalLosses,
            voids: totalVoids,
            winRate: userWinRate,
            roi: userROI,
          });

          setUserTotalProfit(totalProfit);
          setUserTrackerCount(trackers.length);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  // Show loading state while data is being fetched
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
        <PageLoader fullScreen={false} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-auto">
            {/* Single line greeting with waving hand and PRO badge */}
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <h1 className={`font-bold text-foreground flex items-center gap-2 ${
                username.length > 14 
                  ? 'text-sm sm:text-xl lg:text-2xl' 
                  : 'text-base sm:text-2xl lg:text-3xl'
              }`}>
                <span>{getGreeting()} 👋</span>
                <span className="text-primary break-all">@{username}</span>
              </h1>
              {hasActiveSubscription(status) && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500" />
                  <Badge className="bg-gradient-to-r from-cyan-400 to-blue-500 text-white border-0 shadow-lg shadow-cyan-500/50 px-2 py-0.5 text-xs font-bold leading-tight">
                    PRO
                  </Badge>
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground sm:text-base">
              Here's your prediction overview. Keep winning!
            </p>
          </div>
          {/* Hide on mobile since it's in the header, show on desktop */}
          <div className="hidden lg:block">
            <LocationTimeBadge />
          </div>
        </div>
      </div>

      {/* Today's Pick Detail - Show FIRST with blur for unpaid users */}
      {todaysPick && (
        <div className="relative mb-6">
          <Card className={`${
            todaysPick.status === 'won' ? 'bg-success/5 border-success/30' :
            todaysPick.status === 'lost' ? 'bg-destructive/5 border-destructive/30' :
            'bg-muted/30 border-border'
          } ${!hasActiveSubscription(status) ? 'blur-md pointer-events-none select-none' : ''}`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Today's Pick</CardTitle>
                <Badge variant="default">{todaysPick.confidence}% Confidence</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">{todaysPick.sport_title}</p>
                  <h3 className="text-2xl font-bold">
                    {todaysPick.home_team} vs {todaysPick.away_team}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {new Date(todaysPick.commence_time).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Market</p>
                      <p className="text-xl font-semibold">{todaysPick.selection} {todaysPick.line}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground mb-1">Odds</p>
                      <p className="text-2xl font-bold text-primary">{todaysPick.odds.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Lock Overlay for unpaid users */}
          {!hasActiveSubscription(status) && (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-background/60 via-background/80 to-background/90 backdrop-blur-sm rounded-lg">
              <div className="max-w-sm p-6 text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ring-4 ring-primary/10 shadow-lg shadow-primary/20">
                  <Lock className="w-8 h-8 text-primary" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold bg-gradient-to-r from-primary via-primary to-primary/80 bg-clip-text text-transparent">
                    Subscribe to View Pick
                  </h3>
                  
                  <p className="text-sm text-muted-foreground">
                    Get full access to today's prediction with detailed analysis and odds
                  </p>
                </div>

                <Button
                  onClick={() => navigate({ to: "/dashboard/subscription" })}
                  size="lg"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-2xl shadow-primary/50 hover:shadow-primary/70 transition-all duration-300 hover:scale-[1.02] group relative overflow-hidden"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                  <span className="relative flex items-center justify-center gap-2">
                    Unlock Now
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform animate-pulse" />
                  </span>
                </Button>

                <PricingText />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stats Grid - 2 columns on mobile, 3 on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {/* Today's Pick Status - Static with color-coded background */}
        <Card className={`backdrop-blur border-border/50 ${
          todaysPick?.status === 'won' ? 'bg-success/10 border-success/30' :
          todaysPick?.status === 'lost' ? 'bg-destructive/10 border-destructive/30' :
          'bg-muted/50 border-border'
        }`}>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden sm:block p-3 bg-primary/10 rounded-lg">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 relative">
                <p className="text-xs sm:text-sm text-muted-foreground mb-1">Today's Pick</p>
                <p className={`text-xl sm:text-2xl font-bold ${
                  todaysPick?.status === 'won' ? 'text-success' :
                  todaysPick?.status === 'lost' ? 'text-destructive' :
                  'text-foreground'
                }`}>
                  {todaysPick?.status === 'won' ? 'Won' : 
                   todaysPick?.status === 'lost' ? 'Lost' : 
                   'Pending'}
                </p>
                {/* Small icon on mobile - bottom right corner */}
                <div className="sm:hidden absolute -bottom-1 -right-1 p-1.5 bg-primary/10 rounded-md">
                  <Target className="w-4 h-4 text-primary" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Win Rate - Shuffling between Platform and User */}
        <ShufflingStatCard
          icon={Activity}
          iconBgColor="bg-success/10"
          iconColor="text-success"
          platformStat={{
            label: "Win Rate",
            value: `${platformStats?.winRate.toFixed(1) || '0.0'}%`,
            subtitle: `${platformStats?.wins}W · ${platformStats?.losses}L`,
            color: "text-foreground",
          }}
          userStat={{
            label: "Your Win Rate",
            value: `${userStats?.winRate.toFixed(1) || '0.0'}%`,
            subtitle: `${userStats?.wins}W · ${userStats?.losses}L`,
            color: "text-success",
          }}
        />

        {/* User Total Profit - Static */}
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden sm:block p-3 bg-primary/10 rounded-lg">
                <Wallet className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0 relative">
                <p className="text-xs sm:text-sm text-muted-foreground mb-1">Your Total Profit</p>
                <p className={`text-xl sm:text-2xl font-bold truncate ${userTotalProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                  ₦{userTotalProfit.toLocaleString()}
                </p>
                <p className="text-[10px] sm:text-xs text-success">From all trackers</p>
                {/* Small icon on mobile - bottom right corner */}
                <div className="sm:hidden absolute -bottom-1 -right-1 p-1.5 bg-primary/10 rounded-md">
                  <Wallet className="w-4 h-4 text-primary" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Predictions - Shuffling between Platform and User */}
        <ShufflingStatCard
          icon={TrendingUp}
          iconBgColor="bg-blue-500/10"
          iconColor="text-blue-500"
          platformStat={{
            label: "Total Predictions",
            value: `${platformStats?.totalPredictions || 0}`,
            subtitle: "Platform settled",
            color: "text-foreground",
          }}
          userStat={{
            label: "Your Total Bets",
            value: `${userStats?.totalBets || 0}`,
            subtitle: "Since you joined",
            color: "text-blue-500",
          }}
        />

        {/* ROI - Shuffling between Platform and User */}
        <ShufflingStatCard
          icon={DollarSign}
          iconBgColor="bg-purple-500/10"
          iconColor="text-purple-500"
          platformStat={{
            label: "Platform ROI",
            value: `${platformStats?.roi.toFixed(1) || '0.0'}%`,
            subtitle: "Return on investment",
            color: "text-purple-500",
          }}
          userStat={{
            label: "Your ROI",
            value: `${userStats?.roi.toFixed(1) || '0.0'}%`,
            subtitle: "Across all trackers",
            color: "text-purple-500",
          }}
        />

        {/* User Tracker Count - Static */}
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden sm:block p-3 bg-orange-500/10 rounded-lg">
                <Shield className="w-6 h-6 text-orange-500" />
              </div>
              <div className="flex-1 relative">
                <p className="text-xs sm:text-sm text-muted-foreground mb-1">Your Trackers</p>
                <p className="text-xl sm:text-2xl font-bold">{userTrackerCount}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Active Edidangle</p>
                {/* Small icon on mobile - bottom right corner */}
                <div className="sm:hidden absolute -bottom-1 -right-1 p-1.5 bg-orange-500/10 rounded-md">
                  <Shield className="w-4 h-4 text-orange-500" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
