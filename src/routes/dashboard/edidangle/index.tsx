import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Plus, TrendingUp, Trash2, Lock, ArrowRight, Sparkles } from "lucide-react";
import { PageLoader } from "@/components/ui/page-loader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSubscription, hasActiveSubscription } from "@/lib/hooks/useSubscription";
import { useNavigate } from "@tanstack/react-router";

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

export const Route = createFileRoute("/dashboard/edidangle/")({
  component: EdidanglePage,
  pendingComponent: () => (
    <div className="container mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:py-8 lg:px-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Edidangle Trackers</h1>
          <p className="text-sm text-muted-foreground">Progressive doubling stake strategy for daily picks</p>
        </div>
      </div>
      <PageLoader fullScreen={false} />
    </div>
  ),
  // Remove loader - fetch data client-side to avoid SSR auth issues
});

function formatCurrency(value: number): string {
  return `₦${value.toLocaleString()}`;
}

function EdidanglePage() {
  const navigate = Route.useNavigate();
  const { status } = useSubscription();
  const isPremium = hasActiveSubscription(status);

  const [trackers, setTrackers] = useState<EdidangleTracker[]>([]);
  const [userId, setUserId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [bankroll, setBankroll] = useState("");
  const [mode, setMode] = useState<"normal" | "turtle">("normal");
  const [maxLevel, setMaxLevel] = useState<6 | 7 | 8 | 9 | 10>(6);
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [trackerToDelete, setTrackerToDelete] = useState<EdidangleTracker | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const MAX_TRACKERS = 3;
  const trackerCount = trackers.length;
  const canCreateMore = trackerCount < MAX_TRACKERS;

  // Fetch trackers on mount (client-side only)
  useEffect(() => {
    async function fetchTrackers() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          // Redirect to login if not authenticated
          window.location.href = "/";
          return;
        }

        setUserId(user.id);

        const { data, error } = await supabase
          .from("edidangle_trackers")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        
        setTrackers(data as EdidangleTracker[]);
      } catch (err) {
        console.error("Error fetching trackers:", err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchTrackers();
  }, []);

  const LEVEL_MULTIPLIERS = {
    normal: {
      6: [1, 3, 7, 15, 31, 63],
      7: [1, 3, 7, 15, 31, 63, 127],
      8: [1, 3, 7, 15, 31, 63, 127, 255],
    },
  };

  const TURTLE_MIN_BANKROLL = 10000;

  // Calculate min bankroll and base stake based on mode
  let minBankroll: number;
  let calculatedBase: number;
  let levels: Array<{ level: number; multiplier: number; stake: number }>;

  if (mode === "turtle") {
    minBankroll = TURTLE_MIN_BANKROLL;
    calculatedBase = bankroll ? Math.round(Number(bankroll) * 0.05) : 0; // 5% of bankroll
    levels = [{ level: 1, multiplier: 1, stake: calculatedBase }]; // Single "level" for display
  } else {
    const multipliers = LEVEL_MULTIPLIERS.normal[maxLevel as 6 | 7 | 8] || LEVEL_MULTIPLIERS.normal[6];
    const multiplierSum = multipliers.reduce((a, b) => a + b, 0);
    minBankroll = multiplierSum * 100; // Min base stake is ₦100
    calculatedBase = bankroll ? Math.round(Number(bankroll) / multiplierSum) : 0;
    levels = multipliers.map((mult, idx) => ({
      level: idx + 1,
      multiplier: mult,
      stake: Math.round(calculatedBase * mult),
    }));
  }

  const handleCreate = async () => {
    setError("");
    const bankrollNum = Number(bankroll);

    if (!name.trim()) {
      setError("Please enter a tracker name");
      return;
    }

    if (!bankroll || bankrollNum < minBankroll) {
      setError(
        mode === "turtle"
          ? `Minimum bankroll for Turtle mode is ₦${minBankroll.toLocaleString()}`
          : `Minimum bankroll for ${maxLevel} levels is ₦${minBankroll.toLocaleString()}`
      );
      return;
    }

    if (mode !== "turtle" && calculatedBase < 100) {
      setError("Base stake must be at least ₦100. Increase your bankroll.");
      return;
    }

    // Check tracker limit
    if (trackerCount >= MAX_TRACKERS) {
      setError(`You've reached the maximum of ${MAX_TRACKERS} trackers. Delete one to create a new tracker.`);
      return;
    }

    setIsCreating(true);
    try {
      // Get auth session token
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("Not authenticated");
      }

      // Use server-side API endpoint with auth token
      const response = await fetch("/api/edidangle", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`, // Send auth token
        },
        body: JSON.stringify({
          action: "create",
          name: name.trim(),
          startingBankroll: bankrollNum,
          maxLevel: maxLevel,
          mode: mode,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create tracker");
      }

      setIsDialogOpen(false);
      setName("");
      setBankroll("");
      
      // Refresh trackers list
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("edidangle_trackers")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        
        if (data) setTrackers(data as EdidangleTracker[]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create tracker");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteClick = (tracker: EdidangleTracker, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click navigation
    setTrackerToDelete(tracker);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!trackerToDelete) return;

    setIsDeleting(true);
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
          action: "delete",
          trackerId: trackerToDelete.id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete tracker");
      }

      // Refresh trackers list
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("edidangle_trackers")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        
        if (data) setTrackers(data as EdidangleTracker[]);
      }

      setDeleteDialogOpen(false);
      setTrackerToDelete(null);
    } catch (err) {
      console.error("Delete error:", err);
      alert(err instanceof Error ? err.message : "Failed to delete tracker");
    } finally {
      setIsDeleting(false);
    }
  };

  const getWinRate = (tracker: EdidangleTracker) => {
    if (tracker.total_bets === 0) return "0%";
    return `${Math.round((tracker.wins / tracker.total_bets) * 100)}%`;
  };

  const getROI = (tracker: EdidangleTracker) => {
    if (tracker.starting_bankroll === 0) return "0%";
    return `${((tracker.total_profit / tracker.starting_bankroll) * 100).toFixed(1)}%`;
  };

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl">
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Edidangle Trackers</h1>
              <p className="text-sm text-muted-foreground">Track your daily betting strategy</p>
            </div>

            <div className="flex items-center justify-end gap-2 sm:gap-3">
              <Badge variant="outline" className="text-xs sm:text-sm px-2 sm:px-3 py-1 whitespace-nowrap">
                {trackerCount}/{MAX_TRACKERS} trackers
              </Badge>
              
              {/* Show Unlock button for unpaid users, New Tracker for premium */}
              {!isPremium ? (
                <Button
                  onClick={() => navigate({ to: "/dashboard/subscription" })}
                  size="sm"
                  className="whitespace-nowrap bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all group"
                >
                  <Lock className="w-4 h-4 mr-1 sm:mr-2" />
                  <span className="text-xs sm:text-sm">Unlock Trackers</span>
                  <Sparkles className="w-3 h-3 ml-1 sm:ml-2 group-hover:scale-110 transition-transform" />
                </Button>
              ) : (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={!canCreateMore} size="sm" className="whitespace-nowrap">
                      <Plus className="w-4 h-4 mr-1 sm:mr-2" />
                      <span className="text-xs sm:text-sm">New Tracker</span>
                    </Button>
                  </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Edidangle Tracker</DialogTitle>
                <DialogDescription>
                  Progressive stake system for daily picks. Choose your strategy.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* Mode Selection */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold">Strategy Mode</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                      setMode("normal");
                      setMaxLevel(6); // Default to 6 for Normal
                    }}
                      className={`relative p-4 rounded-xl border-2 transition-all ${
                        mode === "normal"
                          ? "border-primary bg-primary/10 shadow-md"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">🔥</span>
                        <span className="font-bold text-lg">Normal</span>
                      </div>
                      <p className="text-xs text-muted-foreground text-left">
                        Aggressive doubling. Higher profit potential.
                      </p>
                      {mode === "normal" && (
                        <div className="absolute top-2 right-2">
                          <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                            <svg className="w-3 h-3 text-primary-foreground" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                      setMode("turtle");
                      setMaxLevel(8); // Default to 8 for Turtle
                    }}
                      className={`relative p-4 rounded-xl border-2 transition-all ${
                        mode === "turtle"
                          ? "border-primary bg-primary/10 shadow-md"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">🐢</span>
                        <span className="font-bold text-lg">Turtle</span>
                      </div>
                      <p className="text-xs text-muted-foreground text-left">
                        Flat 5% stake. Steady & safe.
                      </p>
                      {mode === "turtle" && (
                        <div className="absolute top-2 right-2">
                          <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                            <svg className="w-3 h-3 text-primary-foreground" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </button>
                  </div>
                </div>

                {/* Tracker Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">Tracker Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Main Edidangle"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-12"
                  />
                </div>

                {/* Maximum Level - Only show for Normal mode */}
                {mode === "normal" && (
                  <div className="space-y-2">
                    <Label htmlFor="maxLevel">Maximum Level</Label>
                    <div className="grid grid-cols-3 gap-3">
                      {[6, 7, 8].map((level) => {
                        const levelMultipliers = LEVEL_MULTIPLIERS.normal[level as 6 | 7 | 8];
                        const levelSum = levelMultipliers.reduce((a, b) => a + b, 0);
                        const levelMin = levelSum * 100;
                        
                        return (
                          <button
                            key={level}
                            type="button"
                            onClick={() => setMaxLevel(level)}
                            className={`p-3 sm:p-4 rounded-xl border-2 transition-all ${
                              maxLevel === level
                                ? "border-primary bg-primary/10 shadow-md"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <div className="text-center">
                              <div className="text-xl sm:text-2xl font-bold mb-1">{level}</div>
                              <div className="text-xs text-muted-foreground">Levels</div>
                              <div className="text-xs font-medium text-primary mt-2">
                                Min: ₦{(levelMin / 1000).toFixed(1)}k
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      More levels = Lower risk per level, but higher minimum bankroll needed.
                    </p>
                  </div>
                )}

                {/* Starting Bankroll */}
                <div className="space-y-2">
                  <Label htmlFor="bankroll">Starting Bankroll (₦)</Label>
                  <Input
                    id="bankroll"
                    type="number"
                    min={minBankroll}
                    step="1000"
                    placeholder={`Minimum ₦${minBankroll.toLocaleString()}`}
                    value={bankroll}
                    onChange={(e) => setBankroll(e.target.value)}
                    className="h-12 text-lg"
                  />
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      {mode === "turtle" 
                        ? `Minimum: ₦${minBankroll.toLocaleString()} for Turtle mode`
                        : `Minimum: ₦${minBankroll.toLocaleString()} for ${maxLevel} levels in Normal mode`
                      }
                    </p>
                  </div>
                </div>

                {/* Stake Breakdown Preview */}
                {calculatedBase > 0 && (
                  <div className="space-y-3 p-4 sm:p-5 bg-muted/50 rounded-xl border">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold flex items-center gap-2">
                        <span className="text-2xl">{mode === "normal" ? "🔥" : "🐢"}</span>
                        <span>Your {mode === "normal" ? "Normal" : "Turtle"} Strategy</span>
                      </span>
                      <span className="text-xl font-bold">{formatCurrency(calculatedBase)}</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {mode === "turtle" ? "Flat 5% stake" : "Base stake per level"}
                    </div>

                    {mode === "turtle" ? (
                      // Turtle Mode: Show flat 5% explanation
                      <div className="space-y-3 mt-4">
                        <div className="p-4 bg-background rounded-lg border">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">Every Bet Stake</span>
                            <span className="text-2xl font-bold">{formatCurrency(calculatedBase)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Always 5% of your {bankroll ? "current" : ""} bankroll
                          </p>
                        </div>

                        <div className="text-xs text-muted-foreground space-y-1 pt-3 border-t">
                          <p className="font-semibold mb-2">How Turtle Mode Works:</p>
                          <p className="flex items-center gap-1">
                            <span className="text-green-500">✓</span> <strong>Win:</strong> Bankroll grows → Next stake increases (if compounding on)
                          </p>
                          <p className="flex items-center gap-1">
                            <span className="text-red-500">✗</span> <strong>Lose:</strong> Bankroll drops → Stake stays same until next win
                          </p>
                          <p className="flex items-center gap-1">
                            <span className="text-gray-500">↻</span> <strong>Void/Push:</strong> Money returned → No change
                          </p>
                          <p className="mt-2 text-xs italic">
                            💡 No levels to worry about - just consistent 5% betting every day
                          </p>
                        </div>
                      </div>
                    ) : (
                      // Normal Mode: Show all betting levels
                      <div className="space-y-2 mt-4">
                        <p className="text-sm font-semibold">Your {maxLevel} Betting Levels:</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {levels.map((level) => (
                            <div 
                              key={level.level} 
                              className="flex flex-col p-3 bg-background rounded-lg border hover:border-primary/50 transition-colors"
                            >
                              <span className="text-xs text-muted-foreground mb-1">Level {level.level}</span>
                              <span className="font-mono font-bold text-sm sm:text-base">{formatCurrency(level.stake)}</span>
                              <span className="text-xs text-muted-foreground mt-1">×{level.multiplier}</span>
                            </div>
                          ))}
                        </div>

                        <div className="text-xs text-muted-foreground mt-4 space-y-1 pt-3 border-t">
                          <p className="flex items-center gap-1">
                            <span className="text-green-500">✓</span> Win → Reset to Level 1
                          </p>
                          <p className="flex items-center gap-1">
                            <span className="text-red-500">✗</span> Lose → Move to next level (max Level {maxLevel})
                          </p>
                          <p className="flex items-center gap-1">
                            <span className="text-gray-500">↻</span> Void/Push → Stay at same level
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="w-4 h-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
                  <Button 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)} 
                    disabled={isCreating}
                    className="h-12"
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreate} 
                    disabled={isCreating || !name.trim() || !bankroll}
                    className="h-12"
                  >
                    {isCreating ? "Creating..." : "Lock In & Start Tracking"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
              )}
            </div>
          </div>

      {/* Main Content */}
      <div className="space-y-4">
        {trackers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <TrendingUp className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Trackers Yet</h3>
              <p className="text-muted-foreground mb-4 text-center">
                Create your first Edidangle tracker to start tracking your progressive betting strategy
              </p>
              
              {/* Show different button based on subscription */}
              {!isPremium ? (
                <Button
                  onClick={() => navigate({ to: "/dashboard/subscription" })}
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xl shadow-primary/40 hover:shadow-primary/60 transition-all hover:scale-[1.02] group relative overflow-hidden"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                  <span className="relative flex items-center gap-2">
                    <Lock className="w-5 h-5" />
                    Unlock Trackers
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform animate-pulse" />
                  </span>
                </Button>
              ) : (
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                Create First Tracker
              </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {trackers.map((tracker) => (
              <Card
                key={tracker.id}
                className="cursor-pointer hover:shadow-lg transition-shadow relative"
                onClick={() => navigate({ to: `/dashboard/edidangle/${tracker.id}` })}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-xl">{tracker.name}</CardTitle>
                      {tracker.mode === "turtle" && (
                        <span className="text-xl" title="Turtle Mode">🐢</span>
                      )}
                      {tracker.mode === "normal" && (
                        <span className="text-xl" title="Normal Mode">🔥</span>
                      )}
                    </div>
                    {tracker.is_active && (
                      <Badge variant="default" className="bg-green-500">
                        Active
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    {tracker.mode === "turtle" ? (
                      `${tracker.total_bets} bets • Turtle 5% flat`
                    ) : (
                      <>
                        Level {tracker.current_level} • {tracker.total_bets} bets
                        {tracker.mode && tracker.max_level && (
                          <span className="text-muted-foreground"> • Normal {tracker.max_level}L</span>
                        )}
                      </>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Current Bankroll:</span>
                      <span className="font-semibold">{formatCurrency(tracker.current_bankroll)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Profit:</span>
                      <span
                        className={`font-semibold ${
                          tracker.total_profit > 0 ? "text-green-600" : tracker.total_profit < 0 ? "text-red-600" : ""
                        }`}
                      >
                        {tracker.total_profit > 0 ? "+" : ""}
                        {formatCurrency(tracker.total_profit)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Win Rate:</span>
                      <span className="font-medium">{getWinRate(tracker)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">ROI:</span>
                      <span className="font-medium">{getROI(tracker)}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <div className="flex gap-2 text-xs">
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        {tracker.wins}W
                      </Badge>
                      <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                        {tracker.losses}L
                      </Badge>
                      <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-300">
                        {tracker.voids}V
                      </Badge>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-xs border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                      onClick={(e) => handleDeleteClick(tracker, e)}
                    >
                      <Trash2 className="w-3 h-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="max-w-[90vw] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg sm:text-xl">Delete Tracker?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              Are you sure you want to delete <strong>{trackerToDelete?.name}</strong>? 
              This will permanently delete the tracker and all its bet history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={isDeleting} className="w-full sm:w-auto m-0">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="w-full sm:w-auto bg-destructive text-destructive-foreground hover:bg-destructive/90 m-0"
            >
              {isDeleting ? "Deleting..." : "Delete Tracker"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
        </>
      )}
    </div>
  );
}
