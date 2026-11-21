import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, ChevronRight, Lock, ArrowRight } from "lucide-react";
import { useState } from "react";
import * as React from "react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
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

type DailyPick = {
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
  profit: number | null;
  stake: number | null;
  final_total: number | null;
  reasoning: string | null;
  bookmaker: string | null;
};

export const Route = createFileRoute("/dashboard/results")({
  component: ResultsPage,
  // Keep data cached to prevent refetching on navigation
  staleTime: 30000, // 30 seconds
  gcTime: 5 * 60 * 1000, // 5 minutes
  pendingComponent: () => (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Results Calendar</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Visual history of all daily predictions
        </p>
      </div>
      <PageLoader fullScreen={false} />
    </div>
  ),
  loader: async () => {
    const { data: picks, error } = await supabase
      .from("daily_picks")
      .select("*")
      .order("pick_date", { ascending: false });

    if (error) throw error;
    return { picks: picks as DailyPick[] };
  },
});

function ResultsPage() {
  const navigate = useNavigate();
  const { status } = useSubscription();
  const isPremium = hasActiveSubscription(status);
  
  const { picks } = Route.useLoaderData();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedPick, setSelectedPick] = useState<DailyPick | null>(null);

  // Helper function to check if a date string is today
  const isPickToday = (pickDate: string): boolean => {
    const today = new Date();
    const pick = new Date(pickDate);
    return (
      pick.getDate() === today.getDate() &&
      pick.getMonth() === today.getMonth() &&
      pick.getFullYear() === today.getFullYear()
    );
  };

  // Create a map of date -> pick for quick lookups
  const picksByDate = picks.reduce((acc, pick) => {
    acc[pick.pick_date] = pick;
    return acc;
  }, {} as Record<string, DailyPick>);

  // Get calendar data for current month
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday

  // Generate calendar days
  const calendarDays: (number | null)[] = [];
  
  // Add empty slots for days before month starts
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(null);
  }
  
  // Add actual days
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    setCurrentMonth(new Date());
  };

  const formatDateKey = (year: number, month: number, day: number) => {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case "won":
        return "✓";
      case "lost":
        return "✗";
      case "push":
      case "void":
        return "−";
      case "pending":
        return "⋯";
      default:
        return "";
    }
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case "won":
        return "bg-[#10B981]/20 border-[#10B981] text-[#10B981]";
      case "lost":
        return "bg-destructive/20 border-destructive text-destructive";
      case "push":
      case "void":
        return "bg-gray-600 border-gray-500 text-gray-300";
      case "pending":
        return "bg-white border-gray-300 text-gray-700";
      default:
        return "bg-secondary/40 border-border text-muted-foreground";
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Results Calendar</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Visual history of all daily predictions
        </p>
      </div>

      {/* Calendar Navigation */}
      <div className="mb-6 flex items-center justify-between gap-2">
        <button
          onClick={goToPreviousMonth}
          className="shrink-0 rounded-lg border border-border bg-card p-2 transition-colors hover:bg-secondary/40"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-foreground whitespace-nowrap">
            {monthNames[month]} {year}
          </h2>
          <button
            onClick={goToToday}
            className="shrink-0 rounded-lg border border-border bg-card px-3 py-1 text-sm font-medium transition-colors hover:bg-secondary/40"
          >
            Today
          </button>
        </div>

        <button
          onClick={goToNextMonth}
          className="shrink-0 rounded-lg border border-border bg-card p-2 transition-colors hover:bg-secondary/40"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        {/* Day Names Header */}
        <div className="mb-4 grid grid-cols-7 gap-2">
          {dayNames.map((day) => (
            <div
              key={day}
              className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-2">
          {calendarDays.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const dateKey = formatDateKey(year, month, day);
            const pick = picksByDate[dateKey];
            const isToday =
              day === new Date().getDate() &&
              month === new Date().getMonth() &&
              year === new Date().getFullYear();

            return (
              <div
                key={day}
                onClick={() => pick && setSelectedPick(pick)}
                className={`group relative aspect-square rounded-lg border transition-all ${
                  pick
                    ? `${getStatusColor(pick.status)} border-2 cursor-pointer hover:scale-105 hover:shadow-lg`
                    : "border-dashed border-border bg-secondary/10"
                } ${isToday ? "ring-2 ring-[#10B981] ring-offset-2" : ""}`}
                title={
                  pick
                    ? `${pick.home_team} vs ${pick.away_team} - ${pick.status?.toUpperCase() || 'PENDING'}`
                    : ""
                }
              >
                {/* Day Number */}
                <div className="absolute left-1 top-1 text-xs font-semibold text-foreground">
                  {day}
                </div>

                {/* Status Icon */}
                {pick && (
                  <div className="flex h-full items-center justify-center">
                    <span className={`text-xl sm:text-2xl font-bold ${
                      pick.status === "won" ? "text-[#10B981]" :
                      pick.status === "lost" ? "text-destructive" :
                      pick.status === "push" || pick.status === "void" ? "text-gray-300" :
                      "text-gray-700"
                    }`}>
                      {getStatusIcon(pick.status)}
                    </span>
                  </div>
                )}

                {/* Hover Tooltip - Blur today's pick for unpaid users */}
                {pick && (
                  <div className={`absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg border border-border bg-card p-3 shadow-lg group-hover:block w-64 ${
                    isPickToday(pick.pick_date) && !isPremium ? 'blur-sm' : ''
                  }`}>
                    <p className="text-xs font-semibold text-foreground">
                      {pick.home_team} vs {pick.away_team}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {pick.selection} {pick.line != null ? Number(pick.line) : ''} @ {Number(pick.odds).toFixed(2)}
                    </p>
                    {pick.profit != null && (
                      <p
                        className={`mt-1 text-xs font-semibold ${
                          Number(pick.profit) > 0
                            ? "text-success"
                            : Number(pick.profit) < 0
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {Number(pick.profit) > 0 ? "+" : ""}₦{Number(pick.profit).toFixed(2)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:gap-4 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-[#10B981] bg-[#10B981]/20 flex-shrink-0">
            <span className="text-sm font-bold text-[#10B981]">✓</span>
          </div>
          <span className="text-xs font-medium text-foreground whitespace-nowrap">Win</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-destructive bg-destructive/20 flex-shrink-0">
            <span className="text-sm font-bold text-destructive">✗</span>
          </div>
          <span className="text-xs font-medium text-foreground whitespace-nowrap">Loss</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-gray-500 bg-gray-600 flex-shrink-0">
            <span className="text-sm font-bold text-gray-300">−</span>
          </div>
          <span className="text-xs font-medium text-foreground whitespace-nowrap">Push</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-gray-300 bg-white flex-shrink-0">
            <span className="text-sm font-bold text-gray-700">⋯</span>
          </div>
          <span className="text-xs font-medium text-foreground whitespace-nowrap">Pending</span>
        </div>
      </div>

      {/* Pick Detail Modal */}
      {selectedPick && (
        <PickDetailModal 
          pick={selectedPick} 
          open={!!selectedPick} 
          onClose={() => setSelectedPick(null)}
          isPremium={isPremium}
          onUnlock={() => navigate({ to: "/dashboard/subscription" })}
          isToday={isPickToday(selectedPick.pick_date)}
        />
      )}
    </div>
  );
}

function PickDetailModal({ 
  pick, 
  open, 
  onClose,
  isPremium,
  onUnlock,
  isToday
}: { 
  pick: DailyPick; 
  open: boolean; 
  onClose: () => void;
  isPremium: boolean;
  onUnlock: () => void;
  isToday: boolean;
}) {
  const profit = pick.profit != null ? Number(pick.profit) : null;
  const finalTotal = pick.final_total != null ? Number(pick.final_total) : null;
  
  // Only lock if it's today's pick AND user is not premium
  const shouldLock = isToday && !isPremium;
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6 [&>button]:hidden">
        {/* Blurred content for unpaid users viewing today's pick */}
        <div className={shouldLock ? "blur-md pointer-events-none select-none" : ""}>
        {/* Custom Header - Cleaner Layout */}
        <div className="mb-6">
          {/* Back button and Status badge on top */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={onClose}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              Back
            </button>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
              pick.status === "won" ? "bg-success/15 text-success" :
              pick.status === "lost" ? "bg-destructive/15 text-destructive" :
              pick.status === "push" || pick.status === "void" ? "bg-gray-600 text-gray-300" :
              "bg-white text-gray-700 border border-gray-300"
            }`}>
              {pick.status?.toUpperCase() || 'PENDING'}
            </span>
          </div>
          
          {/* Team names and time centered below */}
          <div className="text-center">
            <h2 className="text-base sm:text-lg font-bold text-foreground leading-tight">
              {pick.home_team} vs {pick.away_team}
            </h2>
            <p className="text-xs text-muted-foreground mt-2">
              {new Date(pick.commence_time).toLocaleString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>

        {/* Selection Details - 3 Column Grid */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-secondary/40 rounded-lg p-2 text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Selection</p>
            <p className="text-base font-bold text-foreground">{pick.selection} {pick.line != null ? Number(pick.line) : ''}</p>
          </div>
          <div className="bg-secondary/40 rounded-lg p-2 text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Odds</p>
            <p className="text-lg font-bold text-cyan-400">{Number(pick.odds).toFixed(2)}</p>
          </div>
          <div className="bg-secondary/40 rounded-lg p-2 text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Stake</p>
            <p className="text-base font-bold text-foreground">₦{pick.stake != null ? Number(pick.stake).toFixed(2) : '0.00'}</p>
          </div>
        </div>

        {/* Sport & Bookmaker */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="bg-secondary/40 rounded-lg p-2 text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Sport</p>
            <p className="text-xs font-bold text-foreground">{pick.sport_title}</p>
          </div>
          <div className="bg-secondary/40 rounded-lg p-2 text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Bookmaker</p>
            <p className="text-xs font-bold text-foreground truncate">{pick.bookmaker || 'N/A'}</p>
          </div>
        </div>

        {/* Final Result (if settled) */}
        {pick.status !== "pending" && finalTotal !== null && (
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="bg-secondary/40 rounded-lg p-2 text-center">
              <p className="text-xs text-muted-foreground mb-0.5">Final Total</p>
              <p className="text-lg font-bold text-foreground">{finalTotal}</p>
            </div>
            <div className="bg-secondary/40 rounded-lg p-2 text-center">
              <p className="text-xs text-muted-foreground mb-0.5">Profit/Loss</p>
              <p className={`text-lg font-bold ${
                profit && profit > 0 ? "text-success" : profit && profit < 0 ? "text-destructive" : "text-muted-foreground"
              }`}>
                {profit !== null ? `${profit > 0 ? '+' : ''}₦${profit.toFixed(2)}` : '₦0.00'}
              </p>
            </div>
          </div>
        )}

        {/* Analysis */}
        {pick.reasoning && (
          <div className="bg-secondary/30 rounded-lg p-2.5 text-xs">
            <p className="text-muted-foreground whitespace-pre-wrap">
              {pick.reasoning.replace(/✅/g, '').trim()}
            </p>
          </div>
        )}
        </div>

        {/* Lock Overlay - only for today's pick for unpaid users */}
        {shouldLock && (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-background/80 via-background/90 to-background/95 backdrop-blur-sm rounded-lg z-50">
            <div className="max-w-sm p-6 text-center space-y-4">
              <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ring-4 ring-primary/10 shadow-lg shadow-primary/20">
                <Lock className="w-8 h-8 text-primary" />
              </div>
              
              <div className="space-y-1">
                <h3 className="text-xl font-bold bg-gradient-to-r from-primary via-primary to-primary/80 bg-clip-text text-transparent">
                  Subscribe to View Today's Pick
                </h3>
                
                <p className="text-sm text-muted-foreground">
                  Unlock full access to today's analysis, odds, and reasoning
                </p>
              </div>

              <Button
                onClick={onUnlock}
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
      </DialogContent>
    </Dialog>
  );
}
