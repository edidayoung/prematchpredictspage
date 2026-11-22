import { createServerFn } from "@tanstack/react-start";

// Server-side cache with 15-minute TTL
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T;
  }
  return null;
}

function setCache<T>(key: string, data: T): void {
  cache.set(key, { data, timestamp: Date.now() });
}

export type PublicStats = {
  totalPredictions: number;
  winRate: number;
  roi: number;
  wins: number;
  losses: number;
  voids: number;
};

export type PublicPick = {
  sport_title: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  selection: string;
  line: number;
  odds: number;
  market: string;
};

export type DayResult = {
  date: string;
  status: "won" | "lost" | "void" | "pending" | null;
  pick?: {
    home_team: string;
    away_team: string;
    selection: string;
    line: number;
    odds: number;
  };
};

/**
 * Get public statistics (no auth required - safe for landing page)
 * Only exposes aggregate numbers, no sensitive data
 */
export const getPublicStats = createServerFn({ method: "GET" }).handler(async (): Promise<PublicStats> => {
  // Check cache first
  const cached = getCached<PublicStats>('public_stats');
  if (cached) return cached;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    // Fetch all settled picks for stats calculation
    const { data: picks, error } = await supabaseAdmin
      .from("daily_picks")
      .select("status, stake, profit")
      .in("status", ["won", "lost", "push", "void"]);

    if (error) {
      console.error("[PUBLIC_STATS] Database error:", error);
      // Return safe defaults instead of exposing error
      return {
        totalPredictions: 0,
        winRate: 0,
        roi: 0,
        wins: 0,
        losses: 0,
        voids: 0,
      };
    }

    const settled = picks || [];
    const wins = settled.filter((p) => p.status === "won").length;
    const losses = settled.filter((p) => p.status === "lost").length;
    const voids = settled.filter((p) => p.status === "push" || p.status === "void").length;
    const decided = wins + losses;
    
    const profit = settled.reduce((sum, p) => sum + Number(p.profit ?? 0), 0);
    const staked = settled.reduce((sum, p) => sum + Number(p.stake ?? 0), 0);

    const result = {
      totalPredictions: settled.length,
      winRate: decided ? (wins / decided) * 100 : 0,
      roi: staked ? (profit / staked) * 100 : 0,
      wins,
      losses,
      voids,
    };

    // Cache the result
    setCache('public_stats', result);
    return result;
  } catch (error) {
    console.error("[PUBLIC_STATS] Fatal error:", error);
    // Never expose errors to public - return safe defaults
    return {
      totalPredictions: 0,
      winRate: 0,
      roi: 0,
      wins: 0,
      losses: 0,
      voids: 0,
    };
  }
});

/**
 * Get today's pick preview (no sensitive data)
 * Only shows basic info - no analysis/reasoning
 */
export const getTodayPickPreview = createServerFn({ method: "GET" }).handler(async (): Promise<PublicPick | null> => {
  // Check cache first
  const cached = getCached<PublicPick | null>('today_pick');
  if (cached !== null) return cached;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    // Get today's date in local timezone
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;
    
    // Fetch today's pick (only basic fields, no reasoning)
    const { data: pick, error } = await supabaseAdmin
      .from("daily_picks")
      .select("sport_title, home_team, away_team, commence_time, selection, line, odds")
      .eq("pick_date", today)
      .maybeSingle();

    if (error || !pick) {
      setCache('today_pick', null);
      return null;
    }

    // Determine market from selection
    let market = "Totals";
    if (pick.selection.toLowerCase().includes("spread")) {
      market = "Spread";
    } else if (pick.selection.toLowerCase().includes("moneyline")) {
      market = "Moneyline";
    }

    const result = {
      sport_title: pick.sport_title,
      home_team: pick.home_team,
      away_team: pick.away_team,
      commence_time: pick.commence_time,
      selection: pick.selection,
      line: Number(pick.line),
      odds: Number(pick.odds),
      market,
    };

    setCache('today_pick', result);
    return result;
  } catch (error) {
    console.error("[TODAY_PICK_PREVIEW] Fatal error:", error);
    return null;
  }
});

/**
 * Get last 14 days of results (calendar view)
 * Includes full pick details for tooltips
 */
export const getLast14Days = createServerFn({ method: "GET" }).handler(async (): Promise<DayResult[]> => {
  // Check cache first
  const cached = getCached<DayResult[]>('last_14_days');
  if (cached) return cached;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    // Generate last 14 dates
    const results: DayResult[] = [];
    const today = new Date();
    
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;
      
      results.push({
        date: dateKey,
        status: null,
        pick: undefined,
      });
    }
    
    // Fetch picks for these dates with full details
    const dateKeys = results.map(r => r.date);
    const { data: picks, error } = await supabaseAdmin
      .from("daily_picks")
      .select("pick_date, status, home_team, away_team, selection, line, odds")
      .in("pick_date", dateKeys);

    if (error) {
      console.error("[LAST_14_DAYS] Database error:", error);
      return results; // Return empty statuses
    }

    // Map picks to results
    const pickMap = new Map(picks?.map(p => [p.pick_date, p]) || []);
    
    for (const result of results) {
      const pick = pickMap.get(result.date);
      if (pick) {
        result.status = pick.status as any;
        result.pick = {
          home_team: pick.home_team,
          away_team: pick.away_team,
          selection: pick.selection,
          line: Number(pick.line),
          odds: Number(pick.odds),
        };
      }
    }

    setCache('last_14_days', results);
    return results;
  } catch (error) {
    console.error("[LAST_14_DAYS] Fatal error:", error);
    // Return empty 14 days
    const results: DayResult[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().slice(0, 10);
      results.push({ date: dateKey, status: null });
    }
    return results;
  }
});


export type AccPick = {
  home_team: string;
  away_team: string;
  home_team_logo: string | null;
  away_team_logo: string | null;
  league: string;
  commence_time: string;
  selection: string;
  odds: number;
  market: string;
};

export type AccSlatePreview = {
  picks: AccPick[];
  total_odds: number;
  slate_date: string;
};

/**
 * Get today's ACC slate preview (3-5 picks combined)
 */
export const getAccSlatePreview = createServerFn({ method: "GET" }).handler(async (): Promise<AccSlatePreview | null> => {
  // Check cache first
  const cached = getCached<AccSlatePreview | null>('acc_slate');
  if (cached !== null) return cached;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    // Get today's date
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;
    
    // Fetch today's ACC slate (need the ID to query picks)
    const { data: slate, error: slateError } = await supabaseAdmin
      .from("acc_slates")
      .select("id, slate_date, total_odds")
      .eq("slate_date", today)
      .maybeSingle();

    if (slateError || !slate) {
      return null;
    }

    // Fetch picks for this slate using slate_id (not slate_date!)
    const { data: picks, error: picksError } = await supabaseAdmin
      .from("acc_picks")
      .select("home_team, away_team, home_team_logo, away_team_logo, league, kickoff, selection, odds, market")
      .eq("slate_id", slate.id)
      .order("kickoff", { ascending: true });

    if (picksError || !picks || picks.length === 0) {
      setCache('acc_slate', null);
      return null;
    }

    const result = {
      picks: picks.map(p => ({
        home_team: p.home_team,
        away_team: p.away_team,
        home_team_logo: p.home_team_logo,
        away_team_logo: p.away_team_logo,
        league: p.league,
        commence_time: p.kickoff,
        selection: p.selection,
        odds: Number(p.odds),
        market: p.market,
      })),
      total_odds: Number(slate.total_odds),
      slate_date: slate.slate_date,
    };

    setCache('acc_slate', result);
    return result;
  } catch (error) {
    console.error("[ACC_SLATE_PREVIEW] Fatal error:", error);
    return null;
  }
});

/**
 * Get last 14 days of ACC slate results
 */
export const getLast14DaysAcc = createServerFn({ method: "GET" }).handler(async (): Promise<DayResult[]> => {
  // Check cache first
  const cached = getCached<DayResult[]>('last_14_days_acc');
  if (cached) return cached;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    // Generate last 14 dates
    const results: DayResult[] = [];
    const today = new Date();
    
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;
      
      results.push({
        date: dateKey,
        status: null,
      });
    }
    
    // Fetch ACC slates for these dates WITH pick details
    const dateKeys = results.map(r => r.date);
    const { data: slates, error } = await supabaseAdmin
      .from("acc_slates")
      .select("id, slate_date, status")
      .in("slate_date", dateKeys);

    if (error) {
      console.error("[LAST_14_DAYS_ACC] Database error:", error);
      return results;
    }

    // For each slate, fetch the first pick for tooltip
    for (const slate of slates || []) {
      const { data: picks, error: picksError } = await supabaseAdmin
        .from("acc_picks")
        .select("home_team, away_team, selection, odds")
        .eq("slate_id", slate.id)
        .order("kickoff", { ascending: true })
        .limit(1);

      if (!picksError && picks && picks.length > 0) {
        const firstPick = picks[0];
        const result = results.find(r => r.date === slate.slate_date);
        if (result) {
          result.status = slate.status as any;
          result.pick = {
            home_team: firstPick.home_team,
            away_team: firstPick.away_team,
            selection: firstPick.selection,
            line: 0, // ACC picks don't have line
            odds: Number(firstPick.odds),
          };
        }
      } else {
        // No picks found, just set status
        const result = results.find(r => r.date === slate.slate_date);
        if (result) {
          result.status = slate.status as any;
        }
      }
    }

    setCache('last_14_days_acc', results);
    return results;
  } catch (error) {
    console.error("[LAST_14_DAYS_ACC] Fatal error:", error);
    const results: DayResult[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().slice(0, 10);
      results.push({ date: dateKey, status: null });
    }
    return results;
  }
});

export type ExpertPickPreview = {
  picks: AccPick[];
  total_odds: number;
  slate_date: string;
};

/**
 * Get today's Expert Pick preview (10 odds slate)
 */
export const getExpertPickPreview = createServerFn({ method: "GET" }).handler(async (): Promise<ExpertPickPreview | null> => {
  // Check cache first
  const cached = getCached<ExpertPickPreview | null>('expert_pick');
  if (cached !== null) return cached;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    // Get today's date
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;
    
    // Fetch today's Expert Pick slate (need the ID to query picks)
    const { data: slate, error: slateError } = await supabaseAdmin
      .from("ten_odds_slates")
      .select("id, slate_date, total_odds")
      .eq("slate_date", today)
      .maybeSingle();

    if (slateError || !slate) {
      return null;
    }

    // Fetch picks for this slate using slate_id
    const { data: picks, error: picksError } = await supabaseAdmin
      .from("ten_odds_picks")
      .select("home_team, away_team, home_team_logo, away_team_logo, league, kickoff, selection, odds, market")
      .eq("slate_id", slate.id)
      .order("kickoff", { ascending: true });

    if (picksError || !picks || picks.length === 0) {
      setCache('expert_pick', null);
      return null;
    }

    const result = {
      picks: picks.map(p => ({
        home_team: p.home_team,
        away_team: p.away_team,
        home_team_logo: p.home_team_logo,
        away_team_logo: p.away_team_logo,
        league: p.league,
        commence_time: p.kickoff,
        selection: p.selection,
        odds: Number(p.odds),
        market: p.market,
      })),
      total_odds: Number(slate.total_odds),
      slate_date: slate.slate_date,
    };

    setCache('expert_pick', result);
    return result;
  } catch (error) {
    console.error("[EXPERT_PICK_PREVIEW] Fatal error:", error);
    return null;
  }
});

/**
 * Get last 14 days of Expert Pick results
 */
export const getLast14DaysExpert = createServerFn({ method: "GET" }).handler(async (): Promise<DayResult[]> => {
  // Check cache first
  const cached = getCached<DayResult[]>('last_14_days_expert');
  if (cached) return cached;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    // Generate last 14 dates
    const results: DayResult[] = [];
    const today = new Date();
    
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;
      
      results.push({
        date: dateKey,
        status: null,
      });
    }
    
    // Fetch Expert Pick slates for these dates WITH pick details
    const dateKeys = results.map(r => r.date);
    const { data: slates, error } = await supabaseAdmin
      .from("ten_odds_slates")
      .select("id, slate_date, status")
      .in("slate_date", dateKeys);

    if (error) {
      console.error("[LAST_14_DAYS_EXPERT] Database error:", error);
      return results;
    }

    // For each slate, fetch the first pick for tooltip
    for (const slate of slates || []) {
      const { data: picks, error: picksError } = await supabaseAdmin
        .from("ten_odds_picks")
        .select("home_team, away_team, selection, odds")
        .eq("slate_id", slate.id)
        .order("kickoff", { ascending: true })
        .limit(1);

      if (!picksError && picks && picks.length > 0) {
        const firstPick = picks[0];
        const result = results.find(r => r.date === slate.slate_date);
        if (result) {
          result.status = slate.status as any;
          result.pick = {
            home_team: firstPick.home_team,
            away_team: firstPick.away_team,
            selection: firstPick.selection,
            line: 0, // Expert picks don't have line
            odds: Number(firstPick.odds),
          };
        }
      } else {
        // No picks found, just set status
        const result = results.find(r => r.date === slate.slate_date);
        if (result) {
          result.status = slate.status as any;
        }
      }
    }

    setCache('last_14_days_expert', results);
    return results;
  } catch (error) {
    console.error("[LAST_14_DAYS_EXPERT] Fatal error:", error);
    const results: DayResult[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().slice(0, 10);
      results.push({ date: dateKey, status: null });
    }
    return results;
  }
});
