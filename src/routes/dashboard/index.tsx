import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUser, signOut } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, LogOut, Trophy } from "lucide-react";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardPage,
});

interface DailyPick {
  id: string;
  pick_date: string;
  home_team: string;
  away_team: string;
  sport_key: string;
  sport_title: string;
  market_type: string;
  selection: string;
  line: string | null;
  odds: number;
  confidence: number;
  commence_time: string;
  status: string | null;
}

// Convert sport_key to readable sport name
function formatSportName(sportKey: string | undefined): string {
  if (!sportKey) return "";
  
  // Extract sport from key (e.g., "soccer_greece_super_league" -> "Soccer")
  const sportMap: Record<string, string> = {
    soccer: "Football",
    icehockey: "Ice Hockey",
    basketball: "Basketball",
    americanfootball: "American Football",
    baseball: "Baseball",
    mma: "MMA",
    boxing: "Boxing",
    tennis: "Tennis",
    cricket: "Cricket",
    rugby: "Rugby",
    handball: "Handball",
    volleyball: "Volleyball",
  };
  
  const sportPrefix = sportKey.split("_")[0]?.toLowerCase() || "";
  return sportMap[sportPrefix] || sportPrefix.charAt(0).toUpperCase() + sportPrefix.slice(1);
}

function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [username, setUsername] = useState<string>("");
  const [todaysPick, setTodaysPick] = useState<DailyPick | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const currentUser = await getCurrentUser();
      
      if (!currentUser) {
        navigate({ to: "/login" });
        return;
      }

      setUser(currentUser);

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("username")
        .eq("id", currentUser.id)
        .single();

      if (profile?.username) {
        setUsername(profile.username);
      } else if (currentUser.user_metadata?.username) {
        setUsername(currentUser.user_metadata.username);
      } else {
        const emailUsername = currentUser.email?.split('@')[0] || 'user';
        setUsername(emailUsername);
      }

      const today = new Date().toISOString().split("T")[0];
      const { data: pick } = await supabase
        .from("daily_picks")
        .select("*")
        .eq("pick_date", today)
        .single();

      if (pick) {
        setTodaysPick(pick);
      }

      setLoading(false);
    }

    loadData();
  }, [navigate]);

  async function handleLogout() {
    await signOut();
    navigate({ to: "/" });
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4 flex items-center justify-between gap-2 max-w-7xl">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-primary flex-shrink-0" />
            <h1 className="text-base sm:text-xl font-bold truncate">PrematchPredict</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <span className="text-xs sm:text-sm text-muted-foreground">
              <span className="hidden sm:inline">Welcome, </span>
              <span className="font-medium text-foreground">@{username}</span>
            </span>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="h-8 px-2 sm:px-3">
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 max-w-4xl">
        <div className="mb-4 sm:mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold mb-1 sm:mb-2">Your Dashboard</h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Track your predictions and manage your betting strategy
          </p>
        </div>

        {/* Today's Pick Card */}
        <Card className="mb-4 sm:mb-8">
          <CardHeader className="pb-3 sm:pb-6">
            <CardTitle className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <span className="text-lg sm:text-xl">Today's Pick</span>
              {todaysPick && (
                <Badge variant="default" className="text-xs">
                  {todaysPick.confidence}% Confidence
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {todaysPick ? (
              <div className="space-y-3 sm:space-y-4">
                {/* Match Info */}
                <div>
                  <div className="text-xs sm:text-sm text-muted-foreground mb-1">
                    {formatSportName(todaysPick.sport_key).toUpperCase()} • {todaysPick.sport_title}
                  </div>
                  <div className="text-lg sm:text-2xl font-bold break-words">
                    {todaysPick.home_team} vs {todaysPick.away_team}
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground mt-1">
                    {new Date(todaysPick.commence_time).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                {/* Prediction */}
                <div className="p-3 sm:p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
                    <div className="w-full sm:w-auto">
                      <div className="text-xs sm:text-sm text-muted-foreground mb-1">
                        Market:
                      </div>
                      <div className="text-base sm:text-xl font-semibold break-words">
                        {todaysPick.selection} {todaysPick.line}
                      </div>
                    </div>
                    <div className="w-full sm:w-auto sm:text-right">
                      <div className="text-xs sm:text-sm text-muted-foreground mb-1">
                        Odds
                      </div>
                      <div className="text-xl sm:text-2xl font-bold text-primary">
                        {todaysPick.odds.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div className="flex items-center justify-center pt-2">
                  <Badge
                    variant="secondary"
                    className="text-xs px-3 py-1"
                  >
                    PENDING
                  </Badge>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 sm:py-8 text-muted-foreground">
                <p className="text-sm sm:text-base">No pick available for today</p>
                <p className="text-xs sm:text-sm mt-2">Check back tomorrow for the next prediction</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Coming Soon Sections */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <Card className="opacity-60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base sm:text-lg">Your Trackers</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs sm:text-sm text-muted-foreground">
                Edidangle trackers coming soon...
              </p>
            </CardContent>
          </Card>

          <Card className="opacity-60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base sm:text-lg">Your Stats</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs sm:text-sm text-muted-foreground">
                Personal statistics coming soon...
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
