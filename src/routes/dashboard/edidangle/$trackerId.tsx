import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TrendingUp, TrendingDown, ArrowLeft } from "lucide-react";
import { PageLoader } from "@/components/ui/page-loader";

type EdidangleTracker = {
  id: string;
  name: string;
  starting_bankroll: number;
  current_bankroll: number;
  base_stake: number;
  current_level: number;
  max_level: number;
  total_bets: number;
  wins: number;
  losses: number;
  voids: number;
  total_profit: number;
  is_active: boolean;
  created_at: string;
};

type EdidangleBet = {
  id: string;
  tracker_id: string;
  pick_id: string;
  level: number;
  stake: number;
  result: string;
  profit: number;
  bankroll_before: number;
  bankroll_after: number;
  created_at: string;
  settled_at: string | null;
};

export const Route = createFileRoute("/dashboard/edidangle/$trackerId")({
  component: EdidangleDetailPage,
  pendingComponent: () => (
    <div className="container mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:py-8 lg:px-8">
      <PageLoader fullScreen={false} />
    </div>
  ),
  loader: async ({ params }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");

    // Get tracker and verify ownership
    const { data: tracker, error: trackerError } = await supabase
      .from("edidangle_trackers")
      .select("*")
      .eq("id", params.trackerId)
      .eq("user_id", user.id)
      .single();

    if (trackerError) throw trackerError;

    // Get bets for this tracker
    const { data: bets, error: betsError } = await supabase
      .from("edidangle_bets")
      .select("*")
      .eq("tracker_id", params.trackerId)
      .order("created_at", { ascending: false });

    if (betsError) throw betsError;

    return { 
      tracker: tracker as EdidangleTracker,
      bets: bets as EdidangleBet[]
    };
  },
});

function formatCurrency(value: number): string {
  return `₦${value.toLocaleString()}`;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function EdidangleDetailPage() {
  const { tracker, bets } = Route.useLoaderData();
  const navigate = useNavigate();

  // Dynamic levels based on max_level (6, 7, or 8)
  const LEVEL_MULTIPLIERS = [1, 3, 7, 15, 31, 63, 127, 255];
  const levels = LEVEL_MULTIPLIERS.slice(0, tracker.max_level).map((mult, idx) => ({
    level: idx + 1,
    multiplier: mult,
    stake: Math.round(tracker.base_stake * mult),
  }));

  const getWinRate = () => {
    if (tracker.total_bets === 0) return "0%";
    return `${Math.round((tracker.wins / tracker.total_bets) * 100)}%`;
  };

  const getROI = () => {
    if (tracker.starting_bankroll === 0) return "0%";
    return `${((tracker.total_profit / tracker.starting_bankroll) * 100).toFixed(1)}%`;
  };

  const getBetResultBadge = (result: string) => {
    switch (result) {
      case "won":
        return <Badge variant="default" className="bg-green-500">Won</Badge>;
      case "lost":
        return <Badge variant="destructive">Lost</Badge>;
      case "void":
        return <Badge variant="outline">Void</Badge>;
      case "push":
        return <Badge variant="outline">Push</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate({ to: "/dashboard/edidangle" })}
          className="gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-bold">{tracker.name}</h1>
          <p className="text-sm text-muted-foreground">
            Created {formatDate(tracker.created_at)}
          </p>
        </div>
      </div>
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Current Bankroll</CardDescription>
              <CardTitle className="text-xl md:text-2xl">{formatCurrency(tracker.current_bankroll)}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Started with {formatCurrency(tracker.starting_bankroll)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Profit</CardDescription>
              <div className="flex items-center gap-2">
                {tracker.total_profit >= 0 ? (
                  <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
                ) : (
                  <TrendingDown className="w-4 h-4 md:w-5 md:h-5 text-red-600" />
                )}
                <CardTitle className={`text-xl md:text-2xl ${
                  tracker.total_profit >= 0 ? "text-green-600" : "text-red-600"
                }`}>
                  {tracker.total_profit > 0 ? "+" : ""}{formatCurrency(tracker.total_profit)}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className={`text-xs ${
                tracker.total_profit >= 0 ? "text-green-600/70" : "text-red-600/70"
              }`}>
                ROI: {getROI()}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Current Level</CardDescription>
              <CardTitle className="text-xl md:text-2xl">Level {tracker.current_level}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Next stake: {formatCurrency(levels[tracker.current_level - 1]?.stake || 0)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Win Rate</CardDescription>
              <CardTitle className="text-xl md:text-2xl">{getWinRate()}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 text-xs">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">{tracker.wins}W</Badge>
                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">{tracker.losses}L</Badge>
                <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-300">{tracker.voids}V</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Betting Levels */}
        <Card>
          <CardHeader>
            <CardTitle>Betting Levels</CardTitle>
            <CardDescription>
              Your {tracker.max_level} progressive stake levels based on ₦{tracker.base_stake.toLocaleString()} base
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`grid grid-cols-2 md:grid-cols-3 gap-3 ${tracker.max_level === 8 ? 'lg:grid-cols-4' : 'lg:grid-cols-6'}`}>
              {levels.map((level) => (
                <div
                  key={level.level}
                  className={`p-4 rounded-lg border-2 text-center ${
                    level.level === tracker.current_level
                      ? "border-primary bg-primary/5"
                      : "border-muted"
                  }`}
                >
                  <p className="text-sm font-medium text-muted-foreground mb-1">Level {level.level}</p>
                  <p className="text-lg font-bold">{formatCurrency(level.stake)}</p>
                  {level.level === tracker.current_level && (
                    <Badge variant="default" className="mt-2 text-xs">Current</Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Bet History */}
        <Card>
          <CardHeader>
            <CardTitle>Bet History</CardTitle>
            <CardDescription>{tracker.total_bets} total bets placed</CardDescription>
          </CardHeader>
          <CardContent>
            {bets.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No bets yet. Your tracker is waiting for daily picks to be settled.</p>
                <p className="text-sm mt-2">Bets will automatically appear here once picks are processed.</p>
              </div>
            ) : (
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Level</TableHead>
                      <TableHead>Stake</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Profit</TableHead>
                      <TableHead>Bankroll</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bets.map((bet) => (
                      <TableRow key={bet.id}>
                        <TableCell className="text-sm">
                          {formatDate(bet.created_at)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">Level {bet.level}</Badge>
                        </TableCell>
                        <TableCell className="font-mono">{formatCurrency(bet.stake)}</TableCell>
                        <TableCell>{getBetResultBadge(bet.result)}</TableCell>
                        <TableCell className={`font-mono ${
                          bet.profit > 0 ? "text-green-600" : bet.profit < 0 ? "text-red-600" : ""
                        }`}>
                          {bet.profit > 0 ? "+" : ""}{formatCurrency(bet.profit)}
                        </TableCell>
                        <TableCell className="font-mono">{formatCurrency(bet.bankroll_after)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  );
}
