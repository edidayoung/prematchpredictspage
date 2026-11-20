import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

// Initialize Supabase with service role key for admin operations
const supabaseUrl = process.env["VITE_SUPABASE_URL"];
const supabaseServiceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
const paystackSecretKey = process.env["PAYSTACK_SECRET_KEY"];

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

if (!paystackSecretKey) {
  throw new Error("Missing Paystack secret key");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Verify Paystack webhook signature
 */
function verifyPaystackSignature(payload: string, signature: string): boolean {
  const hash = crypto
    .createHmac("sha512", paystackSecretKey!)
    .update(payload)
    .digest("hex");
  
  return hash === signature;
}

/**
 * Paystack Webhook Handler
 * Receives payment notifications from Paystack
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Only accept POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Verify Paystack signature
    const signature = req.headers["x-paystack-signature"] as string;
    const payload = JSON.stringify(req.body);

    if (!signature || !verifyPaystackSignature(payload, signature)) {
      console.error("[PAYSTACK_WEBHOOK] Invalid signature");
      return res.status(400).json({ error: "Invalid signature" });
    }

    const event = req.body;

    console.log("[PAYSTACK_WEBHOOK] Event received:", event.event);

    // Handle successful payment
    if (event.event === "charge.success") {
      const data = event.data;
      const reference = data.reference;
      const amount = data.amount / 100; // Convert from kobo to naira
      const email = data.customer.email;

      // Extract metadata
      const userId = data.metadata?.custom_fields?.find(
        (f: any) => f.variable_name === "user_id"
      )?.value;

      const plan = data.metadata?.custom_fields?.find(
        (f: any) => f.variable_name === "plan"
      )?.value;

      if (!userId || !plan) {
        console.error("[PAYSTACK_WEBHOOK] Missing user_id or plan in metadata");
        return res.status(400).json({ error: "Missing metadata" });
      }

      // Calculate subscription end date
      const planDuration = plan === "two_week" ? 14 : 30;
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + planDuration);

      // Update transaction in database
      const { error: txError } = await supabase
        .from("payment_transactions")
        .upsert({
          user_id: userId,
          paystack_reference: reference,
          amount: amount,
          currency: "NGN",
          plan: plan,
          status: "success",
          paid_at: new Date().toISOString(),
        });

      if (txError) {
        console.error("[PAYSTACK_WEBHOOK] Transaction update failed:", txError);
      }

      // Update user subscription status
      const { error: profileError } = await supabase
        .from("user_profiles")
        .update({
          subscription_status: "active",
          subscription_plan: plan,
          subscription_end_date: endDate.toISOString(),
          paystack_customer_code: data.customer.customer_code,
        })
        .eq("id", userId);

      if (profileError) {
        console.error("[PAYSTACK_WEBHOOK] Profile update failed:", profileError);
        return res.status(500).json({ error: "Failed to update profile" });
      }

      console.log(`[PAYSTACK_WEBHOOK] ✅ Subscription activated for user ${userId}`);
      return res.status(200).json({ success: true, message: "Subscription activated" });
    }

    // Handle failed payment
    if (event.event === "charge.failed") {
      const data = event.data;
      const reference = data.reference;

      // Mark transaction as failed
      const { error } = await supabase
        .from("payment_transactions")
        .update({
          status: "failed",
        })
        .eq("paystack_reference", reference);

      if (error) {
        console.error("[PAYSTACK_WEBHOOK] Failed to update transaction:", error);
      }

      console.log(`[PAYSTACK_WEBHOOK] ❌ Payment failed for reference ${reference}`);
      return res.status(200).json({ success: true, message: "Payment failure logged" });
    }

    // Acknowledge other events
    return res.status(200).json({ success: true, message: "Event received" });
  } catch (error: any) {
    console.error("[PAYSTACK_WEBHOOK] Error:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
}
