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
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">PrematchPredict</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Welcome, <span className="font-medium text-foreground">@{username}</span>
            </span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <h2 className="text-3xl font-bold mb-2">Your Dashboard</h2>
          <p className="text-muted-foreground">
            Track your predictions and manage your betting strategy
          </p>
        </div>

        {/* Today's Pick Card */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Today's Pick</span>
              {todaysPick && (
                <Badge variant="default">
                  {todaysPick.confidence}% Confidence
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todaysPick ? (
              <div className="space-y-4">
                {/* Match Info */}
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {formatSportName(todaysPick.sport_key).toUpperCase()} • {todaysPick.sport_title}
                  </div>
                  <div className="text-2xl font-bold">
                    {todaysPick.home_team} vs {todaysPick.away_team}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {new Date(todaysPick.commence_time).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                {/* Prediction */}
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">
                        Market: {todaysPick.market_type}
                      </div>
                      <div className="text-xl font-semibold">
                        {todaysPick.selection} {todaysPick.line}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground mb-1">
                        Odds
                      </div>
                      <div className="text-2xl font-bold text-primary">
                        {todaysPick.odds.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status */}
                {todaysPick.status && (
                  <div>
                    <Badge
                      variant={
                        todaysPick.status === "won"
                          ? "default"
                          : todaysPick.status === "lost"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {todaysPick.status.toUpperCase()}
                    </Badge>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No pick available for today</p>
                <p className="text-sm mt-2">Check back tomorrow for the next prediction</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Coming Soon Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="opacity-60">
            <CardHeader>
              <CardTitle className="text-lg">Your Trackers</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Edidangle trackers coming soon...
              </p>
            </CardContent>
          </Card>

          <Card className="opacity-60">
            <CardHeader>
              <CardTitle className="text-lg">Your Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Personal statistics coming soon...
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
