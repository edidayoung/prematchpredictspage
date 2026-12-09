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
import ShinyText from "@/components/ui/shiny-text";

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
  const { status } = useSubscription();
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

      {/* Today's Pick Detail - Modern Floating Card with Side Padding - ALWAYS SHOW */}
      <div className="relative mb-8 px-4">
        <Card className={`
          shadow-[0_20px_60px_-15px_rgba(0,0,0,0.4)] border border-black/10 overflow-hidden bg-card
          ${!hasActiveSubscription(status) ? 'blur-md pointer-events-none select-none' : ''}
        `}
        style={{
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(0, 0, 0, 0.1)'
        }}
        >
          
          <CardHeader className="pb-2 pt-3 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold text-muted-foreground">Today's Pick</CardTitle>
              {todaysPick ? (
                <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white border-0 shadow-md shadow-green-500/20 px-2.5 py-0.5 text-[10px] font-bold">
                  {todaysPick.confidence}% Confidence
                </Badge>
              ) : (
                <Badge className="bg-gradient-to-r from-orange-500 to-amber-600 text-white border-0 shadow-md shadow-orange-500/20 px-2.5 py-0.5 text-[10px] font-bold">
                  Investigating Best Pick
                </Badge>
              )}
            </div>
          </CardHeader>
          
          <CardContent className="space-y-2.5 pb-4 px-4">
            {todaysPick ? (
              <>
                {/* Sport Title - Compact */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                    {todaysPick.sport_title}
                  </span>
                  <span className="text-[10px] text-muted-foreground">•</span>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(todaysPick.commence_time).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {/* Match Name - Smaller & Bold with ShinyText - DARKER */}
                <h3 className="text-base sm:text-lg font-bold leading-tight">
                  <ShinyText 
                    text={todaysPick.home_team}
                    color="#1f2937"
                    speed={3}
                    shineWidth={60}
                    glow={0.2}
                  /> <span className="text-muted-foreground font-normal text-sm">vs</span> <ShinyText 
                    text={todaysPick.away_team}
                    color="#1f2937"
                    speed={3}
                    shineWidth={60}
                    glow={0.2}
                  />
                </h3>

                {/* Market & Odds - Clean Layout */}
                <div className={`
                  flex items-center justify-between p-2.5 rounded-lg border
                  ${todaysPick.status === 'won' 
                    ? 'bg-green-500 border-green-600' 
                    : todaysPick.status === 'lost'
                    ? 'bg-red-500 border-red-600'
                    : 'bg-gradient-to-br from-primary/5 to-primary/10 border-primary/10'
                  }
                `}>
                  <div className="flex-1">
                    <p className={`text-[9px] font-semibold uppercase tracking-wide mb-0.5 ${
                      todaysPick.status === 'won' ? 'text-green-100' :
                      todaysPick.status === 'lost' ? 'text-red-100' :
                      'text-primary/70'
                    }`}>Market</p>
                    <p className={`text-sm sm:text-base font-bold ${
                      todaysPick.status === 'won' || todaysPick.status === 'lost' ? 'text-white' : 'text-foreground'
                    }`}>
                      {todaysPick.selection} {todaysPick.line}
                    </p>
                  </div>
                  <div className={`w-px h-8 mx-2.5 ${
                    todaysPick.status === 'won' ? 'bg-green-300' :
                    todaysPick.status === 'lost' ? 'bg-red-300' :
                    'bg-primary/20'
                  }`} />
                  <div className="text-right">
                    <p className={`text-[9px] font-semibold uppercase tracking-wide mb-0.5 ${
                      todaysPick.status === 'won' ? 'text-green-100' :
                      todaysPick.status === 'lost' ? 'text-red-100' :
                      'text-primary/70'
                    }`}>Odds</p>
                    <p className={`text-xl sm:text-2xl font-black ${
                      todaysPick.status === 'won' || todaysPick.status === 'lost' ? 'text-white' : 'text-primary'
                    }`}>
                      {todaysPick.odds.toFixed(2)}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* No Pick Available - Placeholder */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                    --- • ---
                  </span>
                </div>

                {/* Placeholder Message with Asterisks */}
                <h3 className="text-base sm:text-lg font-bold leading-tight text-muted-foreground">
                  ************* <span className="font-normal text-sm">VS</span> *************
                </h3>

                {/* Placeholder Market & Odds Box */}
                <div className="flex items-center justify-between p-2.5 rounded-lg border bg-gradient-to-br from-primary/5 to-primary/10 border-primary/10">
                  <div className="flex-1">
                    <p className="text-[9px] font-semibold uppercase tracking-wide mb-0.5 text-primary/70">Market</p>
                    <p className="text-sm sm:text-base font-bold text-muted-foreground">
                      ---
                    </p>
                  </div>
                  <div className="w-px h-8 mx-2.5 bg-primary/20" />
                  <div className="text-right">
                    <p className="text-[9px] font-semibold uppercase tracking-wide mb-0.5 text-primary/70">Odds</p>
                    <p className="text-xl sm:text-2xl font-black text-muted-foreground">
                      ---
                    </p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Lock Overlay for unpaid users - Mobile Optimized & Compact */}
        {!hasActiveSubscription(status) && (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-background/60 via-background/80 to-background/90 backdrop-blur-sm rounded-xl mx-4">
            <div className="max-w-xs sm:max-w-sm w-full px-3 py-4 sm:p-6 text-center space-y-2.5 sm:space-y-4">
              <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ring-4 ring-primary/10 shadow-lg shadow-primary/20">
                <Lock className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
              </div>
              
              <div className="space-y-0.5 sm:space-y-1">
                <h3 className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-primary via-primary to-primary/80 bg-clip-text text-transparent leading-tight">
                  Subscribe to View Pick
                </h3>
                
                <p className="text-[11px] sm:text-sm text-muted-foreground px-1 sm:px-0 leading-snug">
                  Get full access to today's prediction with detailed analysis and odds
                </p>
              </div>

              <Button
                onClick={() => navigate({ to: "/dashboard/subscription" })}
                size="lg"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-2xl shadow-primary/50 hover:shadow-primary/70 transition-all duration-300 hover:scale-[1.02] group relative overflow-hidden text-sm sm:text-base h-10 sm:h-12"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                <span className="relative flex items-center justify-center gap-2">
                  Unlock Now
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-1 transition-transform animate-pulse" />
                </span>
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Pricing text below the card for non-subscribers */}
      {!hasActiveSubscription(status) && (
        <div className="text-center -mt-5 sm:mt-2 mb-8">
          <PricingText />
        </div>
      )}

      {/* Stats Grid - 2 columns on mobile, 3 on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {/* Today's Pick Status - Static with color-coded background */}
        <div className="relative group" style={{ transform: 'skewX(-2deg)' }}>
          <div className={`absolute inset-0 rounded-lg ${
            todaysPick?.status === 'won' ? 'bg-success/30' :
            todaysPick?.status === 'lost' ? 'bg-destructive/30' :
            'bg-success/30'
          } blur-sm`} />
          <Card className={`relative backdrop-blur border-2 ${
            todaysPick?.status === 'won' ? 'bg-success/10 border-success/40' :
            todaysPick?.status === 'lost' ? 'bg-destructive/10 border-destructive/40' :
            'bg-card/50 border-success/40'
          } shadow-lg`}>
            <CardContent className="p-4 sm:p-6" style={{ transform: 'skewX(2deg)' }}>
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="hidden sm:block p-3 bg-success/10 rounded-lg">
                  <Target className="w-6 h-6 text-success" />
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
                  <p className="text-[10px] sm:text-xs text-muted-foreground invisible">Placeholder</p>
                  {/* Small icon on mobile - bottom right corner */}
                  <div className="sm:hidden absolute -bottom-1 -right-1 p-1.5 bg-success/10 rounded-md">
                    <Target className="w-4 h-4 text-success" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Win Rate - Shuffling between Platform and User */}
        <ShufflingStatCard
          icon={Activity}
          iconBgColor="bg-success/10"
          iconColor="text-success"
          borderColor="border-success/40"
          glowColor="bg-success/30"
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
        <div className="relative group" style={{ transform: 'skewX(-2deg)' }}>
          <div className="absolute inset-0 rounded-lg bg-success/30 blur-sm" />
          <Card className="relative bg-card/50 backdrop-blur border-2 border-success/40 shadow-lg">
            <CardContent className="p-4 sm:p-6" style={{ transform: 'skewX(2deg)' }}>
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="hidden sm:block p-3 bg-success/10 rounded-lg">
                  <Wallet className="w-6 h-6 text-success" />
                </div>
                <div className="flex-1 min-w-0 relative">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1">Your Total Profit</p>
                  <p className={`text-xl sm:text-2xl font-bold truncate ${userTotalProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                    ₦{userTotalProfit.toLocaleString()}
                  </p>
                  <p className="text-[10px] sm:text-xs text-success">From all trackers</p>
                  {/* Small icon on mobile - bottom right corner */}
                  <div className="sm:hidden absolute -bottom-1 -right-1 p-1.5 bg-success/10 rounded-md">
                    <Wallet className="w-4 h-4 text-success" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Total Predictions - Shuffling between Platform and User */}
        <ShufflingStatCard
          icon={TrendingUp}
          iconBgColor="bg-blue-500/10"
          iconColor="text-blue-500"
          borderColor="border-blue-500/40"
          glowColor="bg-blue-500/30"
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
          borderColor="border-purple-500/40"
          glowColor="bg-purple-500/30"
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
        <div className="relative group" style={{ transform: 'skewX(-2deg)' }}>
          <div className="absolute inset-0 rounded-lg bg-muted/30 blur-sm" />
          <Card className="relative bg-card/50 backdrop-blur border-2 border-border/40 shadow-lg">
            <CardContent className="p-4 sm:p-6" style={{ transform: 'skewX(2deg)' }}>
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="hidden sm:block p-3 bg-muted/10 rounded-lg">
                  <Shield className="w-6 h-6 text-muted-foreground" />
                </div>
                <div className="flex-1 relative">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1">Your Trackers</p>
                  <p className="text-xl sm:text-2xl font-bold">{userTrackerCount}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Active Edidangle</p>
                  {/* Small icon on mobile - bottom right corner */}
                  <div className="sm:hidden absolute -bottom-1 -right-1 p-1.5 bg-muted/10 rounded-md">
                    <Shield className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
