import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase with service role key (bypasses RLS)
const supabaseUrl = process.env["VITE_SUPABASE_URL"];
const supabaseServiceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Activate user subscription after payment
 * Uses service role to bypass RLS policies
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { userId, plan, reference, amount, endDate } = req.body;

    if (!userId || !plan || !reference || !amount || !endDate) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    console.log(`[ACTIVATE_SUB] Activating subscription for user ${userId}`);

    // Save transaction
    const { error: txError } = await supabaseAdmin
      .from("payment_transactions")
      .insert({
        user_id: userId,
        paystack_reference: reference,
        amount: amount,
        currency: "NGN",
        plan: plan,
        status: "success",
        paid_at: new Date().toISOString(),
      });

    if (txError) {
      console.error("[ACTIVATE_SUB] Transaction error:", txError);
      return res.status(500).json({ error: "Failed to save transaction" });
    }

    // Update user profile (service role bypasses RLS)
    const { error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .update({
        subscription_status: "active",
        subscription_plan: plan,
        subscription_end_date: endDate,
      })
      .eq("id", userId);

    if (profileError) {
      console.error("[ACTIVATE_SUB] Profile update error:", profileError);
      return res.status(500).json({ error: "Failed to activate subscription" });
    }

    console.log(`[ACTIVATE_SUB] ✅ Subscription activated for user ${userId}`);

    return res.status(200).json({ 
      success: true, 
      message: "Subscription activated successfully" 
    });
  } catch (error: any) {
    console.error("[ACTIVATE_SUB] Error:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
}
