import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, TrendingUp, TrendingDown, ArrowLeft, Calculator } from "lucide-react";
import { PageLoader } from "@/components/ui/page-loader";
import { useState, useMemo } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type EdidangleTracker = {
  id: string;
  name: string;
  starting_bankroll: number;
  current_bankroll: number;
  base_stake: number;
  current_level: number;
  max_level: number;
  mode?: string;
  total_bets: number;
  wins: number;
  losses: number;
  voids: number;
  total_profit: number;
  total_deposits: number;
  total_withdrawals: number;
  compounding_enabled: boolean;
  compounding_enabled_at: string | null;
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
  pick?: {
    home_team: string;
    away_team: string;
    selection: string;
    odds: number;
    pick_date: string;
  };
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
      .select(`
        *,
        pick:daily_picks(home_team, away_team, selection, odds, pick_date)
      `)
      .eq("tracker_id", params.trackerId)
      .order("created_at", { ascending: false });

    if (betsError) throw betsError;

    return { 
      tracker: tracker as EdidangleTracker,
      bets: bets as EdidangleBet[]
    };
  },
  staleTime: 0,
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
  const loaderData = Route.useLoaderData();
  const navigate = useNavigate();
  const [projectionDays, setProjectionDays] = useState<string>("30");

  // Local state for optimistic updates
  const [localTracker, setLocalTracker] = useState(loaderData.tracker);
  const [bets] = useState(loaderData.bets);
  
  // Use local tracker state instead of loader data
  const tracker = localTracker;

  // Compounding state
  const [compoundingProcessing, setCompoundingProcessing] = useState(false);
  const [compoundingError, setCompoundingError] = useState("");

  // Dynamic levels based on mode and max_level
  const LEVEL_MULTIPLIERS: Record<string, Record<number, number[]>> = {
    normal: {
      6: [1, 3, 7, 15, 31, 63],
      7: [1, 3, 7, 15, 31, 63, 127],
      8: [1, 3, 7, 15, 31, 63, 127, 255],
    },
    turtle: {
      8: [1, 1.5, 2.5, 4, 6, 9, 13, 18],
      9: [1, 1.5, 2.5, 4, 6, 9, 13, 18, 25],
      10: [1, 1.5, 2.5, 4, 6, 9, 13, 18, 25, 35],
    },
  };

  // Default to normal mode with 6 levels for old trackers
  const mode = tracker.mode || "normal";
  const maxLevel = tracker.max_level || 6;
  const multipliers = LEVEL_MULTIPLIERS[mode]?.[maxLevel] || LEVEL_MULTIPLIERS.normal[6];
  
  const levels = multipliers.map((mult, idx) => ({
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

  // Calculate ROI projection based on historical performance
  const roiProjection = useMemo(() => {
    const days = parseInt(projectionDays);
    const totalSettledBets = tracker.wins + tracker.losses; // Don't count voids
    
    if (totalSettledBets === 0) {
      return {
        days,
        expectedBets: days,
        expectedBankroll: tracker.current_bankroll,
        expectedProfit: 0,
        expectedROI: 0,
        winRate: 0,
        avgOdds: 2.0,
        avgStake: 0,
        isLowSample: true,
      };
    }

    // Historical win rate (excluding voids)
    const winRate = tracker.wins / totalSettledBets;

    // Calculate average odds from bet history
    const wonBets = bets.filter(b => b.result === "won");
    const avgOdds = wonBets.length > 0
      ? wonBets.reduce((sum, bet) => sum + (bet.pick?.odds || 2.0), 0) / wonBets.length
      : 2.0; // Default fallback

    const totalStakeAcrossLevels = levels.reduce((sum, level) => sum + level.stake, 0);
    const avgStake = Math.round(totalStakeAcrossLevels / levels.length);
    const expectedBets = days;

    // Expected profit per bet
    const expectedProfitPerBet = (winRate * avgStake * (avgOdds - 1)) - ((1 - winRate) * avgStake);

    // Total expected profit over period
    const expectedProfit = expectedProfitPerBet * expectedBets;
    const expectedBankroll = tracker.current_bankroll + expectedProfit;
    const expectedROI = (expectedProfit / tracker.current_bankroll) * 100;

    return {
      days,
      expectedBets,
      expectedBankroll,
      expectedProfit,
      expectedROI,
      winRate: winRate * 100,
      avgOdds,
      avgStake,
      isLowSample: totalSettledBets < 10,
    };
  }, [projectionDays, tracker, bets, levels]);

  // Calculate minimum bankroll needed to maintain current base stake
  const multiplierSum = multipliers.reduce((a, b) => a + b, 0);

  // Calculate what base stake WOULD be if compounding were on
  const theoreticalBase = Math.floor(tracker.current_bankroll / multiplierSum);

  // Check if compounding is locked
  const isCompoundingLocked = useMemo(() => {
    if (!tracker.compounding_enabled || !tracker.compounding_enabled_at) {
      return false;
    }
    const enabledAt = new Date(tracker.compounding_enabled_at);
    const unlockAt = new Date(enabledAt.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days
    return new Date() < unlockAt;
  }, [tracker.compounding_enabled, tracker.compounding_enabled_at]);

  // Calculate days remaining in lock
  const daysRemainingInLock = useMemo(() => {
    if (!isCompoundingLocked || !tracker.compounding_enabled_at) return 0;
    const enabledAt = new Date(tracker.compounding_enabled_at);
    const unlockAt = new Date(enabledAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    const msRemaining = unlockAt.getTime() - new Date().getTime();
    return Math.ceil(msRemaining / (24 * 60 * 60 * 1000));
  }, [isCompoundingLocked, tracker.compounding_enabled_at]);

  const handleCompoundingToggle = async () => {
    setCompoundingError("");

    // If trying to turn OFF and it's locked, block it
    if (tracker.compounding_enabled && isCompoundingLocked) {
      setCompoundingError(`Compounding is locked for ${daysRemainingInLock} more day${daysRemainingInLock > 1 ? 's' : ''}. You must keep it enabled for 7 days after turning it on.`);
      return;
    }

    const newState = !tracker.compounding_enabled;
    const previousTracker = { ...tracker };

    // OPTIMISTIC UPDATE: Update UI immediately
    setLocalTracker({
      ...tracker,
      compounding_enabled: newState,
      compounding_enabled_at: newState ? new Date().toISOString() : null,
    });

    setCompoundingProcessing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("Not authenticated");
      }

      const response = await fetch("/api/edidangle", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "toggle_compounding",
          trackerId: tracker.id,
          enabled: newState,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to toggle compounding");
      }

      // Update with actual result from server (may include rebased base stake)
      if (result.wasRebased && result.newBaseStake) {
        setLocalTracker({
          ...tracker,
          compounding_enabled: newState,
          compounding_enabled_at: newState ? new Date().toISOString() : null,
          base_stake: result.newBaseStake,
        });
      }
    } catch (err) {
      // REVERT on error
      setLocalTracker(previousTracker);
      setCompoundingError(err instanceof Error ? err.message : "Failed to toggle compounding");
    } finally {
      setCompoundingProcessing(false);
    }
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
      {/* Header - Mobile Optimized */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Back + Title */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate({ to: "/dashboard/edidangle" })}
              className="gap-2 flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold truncate">{tracker.name}</h1>
              {tracker.mode === "turtle" && (
                <span className="text-xl sm:text-2xl flex-shrink-0" title="Turtle Mode">🐢</span>
              )}
              {tracker.mode === "normal" && (
                <span className="text-xl sm:text-2xl flex-shrink-0" title="Normal Mode">🔥</span>
              )}
            </div>
          </div>
          
          {/* Right: Mode Badge */}
          <Badge variant="outline" className="flex-shrink-0">
            {tracker.mode === "turtle" ? "Turtle" : "Normal"}
          </Badge>
        </div>
        
        {/* Meta info below */}
        <p className="text-sm text-muted-foreground">
          Created {formatDate(tracker.created_at)}
          {tracker.mode !== "turtle" && ` • ${tracker.max_level} Levels`}
        </p>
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
              <CardDescription className="text-xs">
                {tracker.mode === "turtle" ? "Next Stake (5%)" : "Current Level"}
              </CardDescription>
              <CardTitle className="text-xl md:text-2xl">
                {tracker.mode === "turtle" 
                  ? formatCurrency(
                      tracker.compounding_enabled 
                        ? Math.round(tracker.current_bankroll * 0.05)
                        : Math.round(tracker.starting_bankroll * 0.05)
                    )
                  : `Level ${tracker.current_level}`
                }
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                {tracker.mode === "turtle"
                  ? (tracker.compounding_enabled ? "Compounding enabled" : "Fixed 5% stake")
                  : `Next stake: ${formatCurrency(levels[tracker.current_level - 1]?.stake || 0)}`
                }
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

        {/* ROI Projection */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="w-5 h-5" />
                  ROI Projection
                </CardTitle>
                <CardDescription>
                  Expected returns based on your historical performance
                </CardDescription>
              </div>
              <ToggleGroup 
                type="single" 
                value={projectionDays} 
                onValueChange={(value) => value && setProjectionDays(value)}
                className="gap-1"
              >
                <ToggleGroupItem value="14" size="sm">14d</ToggleGroupItem>
                <ToggleGroupItem value="30" size="sm">30d</ToggleGroupItem>
                <ToggleGroupItem value="90" size="sm">90d</ToggleGroupItem>
                <ToggleGroupItem value="183" size="sm">183d</ToggleGroupItem>
              </ToggleGroup>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {roiProjection.isLowSample && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Projection accuracy improves with more historical data. Currently based on {tracker.wins + tracker.losses} settled bets.
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Expected Bets</p>
                <p className="text-2xl font-bold">{roiProjection.expectedBets}</p>
                <p className="text-xs text-muted-foreground">Over {roiProjection.days} days</p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Expected Bankroll</p>
                <p className="text-2xl font-bold">{formatCurrency(roiProjection.expectedBankroll)}</p>
                <p className={`text-xs ${roiProjection.expectedProfit >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {roiProjection.expectedProfit > 0 ? "+" : ""}{formatCurrency(roiProjection.expectedProfit)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Expected ROI</p>
                <p className={`text-2xl font-bold ${roiProjection.expectedROI >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {roiProjection.expectedROI > 0 ? "+" : ""}{roiProjection.expectedROI.toFixed(1)}%
                </p>
                <p className="text-xs text-muted-foreground">Based on current bankroll</p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Assumptions</p>
                <p className="text-sm font-medium">{roiProjection.winRate.toFixed(1)}% win rate</p>
                <p className="text-xs text-muted-foreground">Avg odds: {roiProjection.avgOdds.toFixed(2)}</p>
              </div>
            </div>

            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">
                <strong>Note:</strong> Projections assume 1 bet per day at average stake across all levels ({formatCurrency(roiProjection.avgStake)}). 
                Actual results may vary based on winning/losing streaks and level progression.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Compounding Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Compounding
            </CardTitle>
            <CardDescription>
              Automatically increase your base stake as your bankroll grows
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {compoundingError && (
              <Alert variant="destructive">
                <AlertDescription>{compoundingError}</AlertDescription>
              </Alert>
            )}

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="compounding-toggle" className="text-base font-semibold">
                  Compounding {tracker.compounding_enabled ? "ON" : "OFF"}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {tracker.compounding_enabled 
                    ? "Base stake increases on wins at Level 1" 
                    : "Base stake stays fixed at current amount"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isCompoundingLocked && (
                  <span className="text-xs text-muted-foreground">
                    🔒 {daysRemainingInLock}d
                  </span>
                )}
                <Switch
                  id="compounding-toggle"
                  checked={tracker.compounding_enabled}
                  onCheckedChange={handleCompoundingToggle}
                  disabled={compoundingProcessing || (tracker.compounding_enabled && isCompoundingLocked)}
                />
              </div>
            </div>

            {isCompoundingLocked && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Compounding is locked for {daysRemainingInLock} more day{daysRemainingInLock > 1 ? 's' : ''}. 
                  You must keep it enabled for 7 days after turning it on.
                </AlertDescription>
              </Alert>
            )}

            <div className="p-4 bg-muted rounded-lg space-y-3 relative">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Current Base Stake</p>
                  <p className="text-xl font-bold">{formatCurrency(tracker.base_stake)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Current Bankroll</p>
                  <p className="text-xl font-bold">{formatCurrency(tracker.current_bankroll)}</p>
                </div>
              </div>

              {!tracker.compounding_enabled && theoreticalBase > tracker.base_stake && (
                <div className="pt-3 border-t">
                  <p className="text-sm font-medium mb-2">If compounding were ON:</p>
                  <div className="space-y-1 text-sm">
                    <p>Base Stake would be: <strong>{formatCurrency(theoreticalBase)}</strong></p>
                    <p className="text-green-600">
                      ↑ +{Math.round(((theoreticalBase - tracker.base_stake) / tracker.base_stake) * 100)}% higher stakes
                    </p>
                  </div>
                </div>
              )}

              {tracker.compounding_enabled && tracker.current_level !== 1 && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Base stake will recalculate on your next win when you return to Level 1.
                  </AlertDescription>
                </Alert>
              )}

              {/* Info Icon - Bottom Right */}
              <Popover>
                <PopoverTrigger asChild>
                  <button className="absolute bottom-2 right-2 p-1.5 rounded-full hover:bg-background transition-colors">
                    <Info className="h-4 w-4 text-primary" />
                  </button>
                </PopoverTrigger>
                <PopoverContent 
                  className="w-80 sm:w-96" 
                  align="end" 
                  alignOffset={-20}
                  side="top" 
                  sideOffset={8}
                >
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">How it works:</h4>
                    <ul className="text-xs space-y-1.5 text-muted-foreground">
                      <li>• Base only increases, never decreases (protects you on losses)</li>
                      <li>• All level stakes scale automatically with the new base</li>
                      <li>• Works with deposits and withdrawals</li>
                      <li>• Can turn ON anytime, but stays ON for minimum 7 days</li>
                    </ul>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </CardContent>
        </Card>

        {/* Betting Levels - Hide for Turtle mode */}
        {tracker.mode !== "turtle" && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    Betting Levels
                    <span className="text-xl">🔥</span>
                  </CardTitle>
                  <CardDescription>
                    Your {tracker.max_level} progressive stake levels based on ₦{tracker.base_stake.toLocaleString()} base
                  </CardDescription>
                </div>
                <Badge variant="outline">Normal Mode</Badge>
              </div>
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
                    <p className="text-xs text-muted-foreground mt-1">×{level.multiplier}</p>
                    {level.level === tracker.current_level && (
                      <Badge variant="default" className="mt-2 text-xs">Current</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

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
