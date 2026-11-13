import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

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
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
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
  const { picks } = Route.useLoaderData();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedPick, setSelectedPick] = useState<DailyPick | null>(null);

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
        return "bg-success/20 border-success text-success";
      case "lost":
        return "bg-destructive/20 border-destructive text-destructive";
      case "push":
      case "void":
        return "bg-muted border-border text-muted-foreground";
      case "pending":
        return "bg-[#10B981]/20 border-[#10B981] text-[#10B981]";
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
                      pick.status === "won" ? "text-success" :
                      pick.status === "lost" ? "text-destructive" :
                      pick.status === "push" || pick.status === "void" ? "text-muted-foreground" :
                      "text-[#10B981]"
                    }`}>
                      {getStatusIcon(pick.status)}
                    </span>
                  </div>
                )}

                {/* Hover Tooltip - Only on hover */}
                {pick && (
                  <div className="absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg border border-border bg-card p-3 shadow-lg group-hover:block w-64">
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
          <div className="flex h-7 w-7 items-center justify-center rounded border border-success bg-success/20 flex-shrink-0">
            <span className="text-sm font-bold text-success">✓</span>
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
          <div className="flex h-7 w-7 items-center justify-center rounded border border-border bg-muted flex-shrink-0">
            <span className="text-sm font-bold text-muted-foreground">−</span>
          </div>
          <span className="text-xs font-medium text-foreground whitespace-nowrap">Push</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-[#10B981] bg-[#10B981]/20 flex-shrink-0">
            <span className="text-sm font-bold text-[#10B981]">⋯</span>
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
        />
      )}
    </div>
  );
}

function PickDetailModal({ pick, open, onClose }: { pick: DailyPick; open: boolean; onClose: () => void }) {
  const profit = pick.profit != null ? Number(pick.profit) : null;
  const finalTotal = pick.final_total != null ? Number(pick.final_total) : null;
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6 [&>button]:hidden">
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
              pick.status === "push" || pick.status === "void" ? "bg-muted text-muted-foreground" :
              "bg-cyan-600/15 text-cyan-600"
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
      </DialogContent>
    </Dialog>
  );
}
