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
  
  // Level multipliers for calculating minimum bankroll
  const LEVEL_MULTIPLIERS = {
    normal: {
      6: [1, 3, 7, 15, 31, 63],           // Sum: 120
      7: [1, 3, 7, 15, 31, 63, 127],      // Sum: 247
      8: [1, 3, 7, 15, 31, 63, 127, 255], // Sum: 502
    },
    turtle: {
      8: [1, 1.5, 2.5, 4, 6, 9, 13, 18],              // Sum: 55
      9: [1, 1.5, 2.5, 4, 6, 9, 13, 18, 25],          // Sum: 80
      10: [1, 1.5, 2.5, 4, 6, 9, 13, 18, 25, 35],     // Sum: 115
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
  
  // Validate maxLevel based on mode
  if (selectedMode === "normal" && ![6, 7, 8].includes(selectedMaxLevel)) {
    return res.status(400).json({ error: "Normal mode: maxLevel must be 6, 7, or 8" });
  }
  
  if (selectedMode === "turtle" && ![8, 9, 10].includes(selectedMaxLevel)) {
    return res.status(400).json({ error: "Turtle mode: maxLevel must be 8, 9, or 10" });
  }

  if (!["normal", "turtle"].includes(selectedMode)) {
    return res.status(400).json({ error: "mode must be 'normal' or 'turtle'" });
  }

  const multipliers = selectedMode === "normal"
    ? LEVEL_MULTIPLIERS.normal[selectedMaxLevel as 6 | 7 | 8]
    : LEVEL_MULTIPLIERS.turtle[selectedMaxLevel as 8 | 9 | 10];
  const multiplierSum = multipliers.reduce((a, b) => a + b, 0);
  const minBankroll = multiplierSum * MIN_BASE_STAKE;

  const bankroll = Number(startingBankroll);

  if (bankroll < minBankroll) {
    return res.status(400).json({
      error: `Minimum bankroll for ${selectedMaxLevel} levels in ${selectedMode} mode is ₦${minBankroll.toLocaleString()}`,
    });
  }

  const baseStake = Math.round(bankroll / multiplierSum);

  if (baseStake < MIN_BASE_STAKE) {
    return res.status(400).json({
      error: `Base stake (₦${baseStake}) is below minimum (₦${MIN_BASE_STAKE}). Increase your bankroll.`,
    });
  }

  try {
    const { data: tracker, error } = await supabase
      .from("edidangle_trackers")
      .insert({
        user_id: userId, // USER'S ID FROM AUTH TOKEN
        name,
        starting_bankroll: bankroll,
        current_bankroll: bankroll,
        base_stake: baseStake,
        current_level: 1,
        max_level: selectedMaxLevel,
        mode: selectedMode,
        total_bets: 0,
        wins: 0,
        losses: 0,
        voids: 0,
        total_profit: 0,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;

    console.log(`[EDIDANGLE] ✅ User ${userId} created tracker: ${name} (₦${bankroll} → Base ₦${baseStake}, Max Level ${selectedMaxLevel}, Mode: ${selectedMode})`);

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
