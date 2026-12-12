import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase client with service role key for admin operations
const supabaseUrl = process.env["VITE_SUPABASE_URL"];
const supabaseServiceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Helper to get authenticated user from request
async function getAuthenticatedUser(req: VercelRequest) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    throw new Error("No authorization header");
  }

  const token = authHeader.replace("Bearer ", "");
  
  const { data: { user }, error } = await supabase.auth.getUser(token);
  
  if (error || !user) {
    throw new Error("Invalid or expired token");
  }
  
  return user;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Get authenticated user from request
    const user = await getAuthenticatedUser(req);
    
    const { action } = req.body;

    if (action === "create") {
      return await handleCreateTracker(req, res, user.id);
    } else if (action === "delete") {
      return await handleDeleteTracker(req, res, user.id);
    } else if (action === "toggle_compounding") {
      return await handleToggleCompounding(req, res, user.id);
    } else {
      return res.status(400).json({ error: "Invalid action" });
    }
  } catch (error: any) {
    console.error("[EDIDANGLE API] Error:", error);
    
    if (error.message.includes("token") || error.message.includes("authorization")) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
}

async function handleCreateTracker(req: VercelRequest, res: VercelResponse, userId: string) {
  const MIN_BASE_STAKE = 100;
  const MAX_TRACKERS_PER_USER = 3;
  const TURTLE_MIN_BANKROLL = 10000; // ₦10,000 minimum for Turtle mode
  
  // Level multipliers for calculating minimum bankroll (NORMAL MODE ONLY)
  const LEVEL_MULTIPLIERS = {
    normal: {
      6: [1, 3, 7, 15, 31, 63],           // Sum: 120
      7: [1, 3, 7, 15, 31, 63, 127],      // Sum: 247
      8: [1, 3, 7, 15, 31, 63, 127, 255], // Sum: 502
    },
  };

  const { name, startingBankroll, maxLevel = 6, mode = "normal" } = req.body;

  if (!name || !startingBankroll) {
    return res.status(400).json({ error: "Missing name or startingBankroll" });
  }

  // Check current tracker count for this user
  const { data: existingTrackers, error: countError } = await supabase
    .from("edidangle_trackers")
    .select("id")
    .eq("user_id", userId);

  if (countError) {
    console.error("[EDIDANGLE] Error checking tracker count:", countError);
    return res.status(500).json({ error: "Failed to check tracker limit" });
  }

  if (existingTrackers && existingTrackers.length >= MAX_TRACKERS_PER_USER) {
    return res.status(400).json({
      error: `Maximum of ${MAX_TRACKERS_PER_USER} trackers reached. Delete a tracker to create a new one.`,
    });
  }

  const selectedMaxLevel = Number(maxLevel);
  const selectedMode = String(mode) as "normal" | "turtle";
  
  if (!["normal", "turtle"].includes(selectedMode)) {
    return res.status(400).json({ error: "mode must be 'normal' or 'turtle'" });
  }

  const bankroll = Number(startingBankroll);
  let baseStake: number;
  let minBankroll: number;
  let turtleBaseStake: number | null = null;

  if (selectedMode === "turtle") {
    // TURTLE MODE: Flat 5% system
    minBankroll = TURTLE_MIN_BANKROLL;
    
    if (bankroll < minBankroll) {
      return res.status(400).json({
        error: `Minimum bankroll for Turtle mode is ₦${minBankroll.toLocaleString()}`,
      });
    }

    // For Turtle mode: base_stake is not used in calculations, but we store it for compatibility
    baseStake = Math.round(bankroll * 0.05); // Store 5% as base_stake
    turtleBaseStake = baseStake; // Store in turtle_base_stake column
    
    console.log(`[EDIDANGLE] Turtle tracker: 5% of ₦${bankroll} = ₦${baseStake}`);
  } else {
    // NORMAL MODE: Traditional multiplier system
    // Validate maxLevel for Normal mode
    if (![6, 7, 8].includes(selectedMaxLevel)) {
      return res.status(400).json({ error: "Normal mode: maxLevel must be 6, 7, or 8" });
    }

    const multipliers = LEVEL_MULTIPLIERS.normal[selectedMaxLevel as 6 | 7 | 8];
    const multiplierSum = multipliers.reduce((a, b) => a + b, 0);
    minBankroll = multiplierSum * MIN_BASE_STAKE;

    if (bankroll < minBankroll) {
      return res.status(400).json({
        error: `Minimum bankroll for ${selectedMaxLevel} levels in Normal mode is ₦${minBankroll.toLocaleString()}`,
      });
    }

    baseStake = Math.round(bankroll / multiplierSum);

    if (baseStake < MIN_BASE_STAKE) {
      return res.status(400).json({
        error: `Base stake (₦${baseStake}) is below minimum (₦${MIN_BASE_STAKE}). Increase your bankroll.`,
      });
    }
  }

  try {
    const insertData: any = {
      user_id: userId,
      name,
      starting_bankroll: bankroll,
      current_bankroll: bankroll,
      base_stake: baseStake,
      current_level: 1,
      max_level: selectedMode === "turtle" ? 1 : selectedMaxLevel, // Turtle always has 1 "level"
      mode: selectedMode,
      total_bets: 0,
      wins: 0,
      losses: 0,
      voids: 0,
      total_profit: 0,
      total_deposits: 0,
      total_withdrawals: 0,
      compounding_enabled: false,
      compounding_enabled_at: null,
      is_active: true,
    };

    // Add turtle_base_stake for Turtle mode
    if (selectedMode === "turtle") {
      insertData.turtle_base_stake = turtleBaseStake;
    }

    const { data: tracker, error } = await supabase
      .from("edidangle_trackers")
      .insert(insertData)
      .select()
      .single();

    if (error) throw error;

    console.log(`[EDIDANGLE] ✅ User ${userId} created tracker: ${name} (₦${bankroll} → ${selectedMode === "turtle" ? "5% Flat Stake" : `Base ₦${baseStake}`}, Mode: ${selectedMode})`);

    return res.status(200).json({
      success: true,
      tracker,
    });
  } catch (error: any) {
    console.error("[EDIDANGLE] Create error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to create tracker",
    });
  }
}

async function handleDeleteTracker(req: VercelRequest, res: VercelResponse, userId: string) {
  const { trackerId } = req.body;

  if (!trackerId) {
    return res.status(400).json({ error: "Missing trackerId" });
  }

  try {
    // Ensure user can only delete their own trackers
    const { error } = await supabase
      .from("edidangle_trackers")
      .delete()
      .eq("id", trackerId)
      .eq("user_id", userId); // Security: only delete if tracker belongs to this user

    if (error) throw error;

    console.log(`[EDIDANGLE] ✅ User ${userId} deleted tracker: ${trackerId}`);

    return res.status(200).json({
      success: true,
      message: "Tracker deleted successfully",
    });
  } catch (error: any) {
    console.error("[EDIDANGLE] Delete error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to delete tracker",
    });
  }
}

async function handleToggleCompounding(req: VercelRequest, res: VercelResponse, userId: string) {
  const { trackerId, enabled } = req.body;

  if (!trackerId || typeof enabled !== "boolean") {
    return res.status(400).json({ error: "Missing trackerId or enabled flag" });
  }

  try {
    // Fetch tracker and verify ownership
    const { data: tracker, error: fetchError } = await supabase
      .from("edidangle_trackers")
      .select("*")
      .eq("id", trackerId)
      .eq("user_id", userId) // Security: ensure user owns this tracker
      .single();

    if (fetchError || !tracker) {
      return res.status(404).json({ error: "Tracker not found" });
    }

    // Check if trying to turn OFF while locked
    if (!enabled && tracker.compounding_enabled && tracker.compounding_enabled_at) {
      const enabledAt = new Date(tracker.compounding_enabled_at);
      const unlockAt = new Date(enabledAt.getTime() + 7 * 24 * 60 * 60 * 1000);
      const now = new Date();

      if (now < unlockAt) {
        const daysRemaining = Math.ceil((unlockAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
        return res.status(400).json({ 
          error: `Compounding is locked for ${daysRemaining} more day${daysRemaining > 1 ? 's' : ''}` 
        });
      }
    }

    // Calculate multiplier sum for rebase if turning ON at Level 1
    const LEVEL_MULTIPLIERS = {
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

    const trackerMode = (tracker.mode || "normal") as "normal" | "turtle";
    const multipliers = trackerMode === "normal"
      ? LEVEL_MULTIPLIERS.normal[tracker.max_level as 6 | 7 | 8]
      : LEVEL_MULTIPLIERS.turtle[tracker.max_level as 8 | 9 | 10];

    if (!multipliers) {
      return res.status(500).json({ error: "Invalid tracker configuration" });
    }

    const multiplierSum = multipliers.reduce((a, b) => a + b, 0);
    let newBaseStake = tracker.base_stake;
    let didRebase = false;

    // If turning ON compounding AND at Level 1, recalculate immediately
    if (enabled && tracker.current_level === 1) {
      newBaseStake = Math.floor(tracker.current_bankroll / multiplierSum);
      // Use max to prevent base from EVER going down
      newBaseStake = Math.max(tracker.base_stake, newBaseStake);
      didRebase = newBaseStake !== tracker.base_stake;
    }

    // Note: When turning OFF, base stake stays at current level (never decreases)

    // Update tracker
    const updateData: any = {
      compounding_enabled: enabled,
      compounding_enabled_at: enabled ? new Date().toISOString() : null,
    };

    if (didRebase) {
      updateData.base_stake = newBaseStake;
    }

    const { error: updateError } = await supabase
      .from("edidangle_trackers")
      .update(updateData)
      .eq("id", trackerId)
      .eq("user_id", userId); // Security: only update if tracker belongs to this user

    if (updateError) throw updateError;

    console.log(`[EDIDANGLE] ✅ User ${userId} ${enabled ? 'enabled' : 'disabled'} compounding for tracker ${trackerId}${didRebase ? ` (rebased to ₦${newBaseStake})` : ""}`);

    return res.status(200).json({
      success: true,
      message: enabled ? "Compounding enabled" : "Compounding disabled",
      newBaseStake: didRebase ? newBaseStake : tracker.base_stake,
      wasRebased: didRebase,
    });
  } catch (error: any) {
    console.error("[EDIDANGLE] Toggle compounding error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to toggle compounding",
    });
  }
}
