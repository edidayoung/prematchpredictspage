import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CreditCard, Check, AlertCircle, Calendar, Clock } from "lucide-react";
import { useSubscription, formatEndDate } from "@/lib/hooks/useSubscription";
import { getCurrentUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard/subscription")({
  component: SubscriptionPage,
});

// Paystack public key from environment
const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;

// Plan pricing (in Naira)
const PLANS = {
  two_week: {
    name: "2 Weeks",
    price: 4227, // $2.59 * 1633 NGN/USD
    description: "Perfect for trying out",
    duration: 14,
  },
  one_month: {
    name: "1 Month",
    price: 7414, // $4.54 * 1633 NGN/USD
    description: "Best value - 12% savings",
    duration: 30,
  },
};

type Plan = keyof typeof PLANS;

function SubscriptionPage() {
  const navigate = useNavigate();
  const { status, plan, endDate, isLoading } = useSubscription();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    async function fetchUser() {
      const user = await getCurrentUser();
      if (user) {
        setUserEmail(user.email || "");
      }
    }
    fetchUser();
  }, []);

  const handlePayment = async (selectedPlan: Plan) => {
    setError("");
    setPaying(true);

    try {
      const user = await getCurrentUser();
      if (!user) {
        setError("Please log in to continue");
        setPaying(false);
        return;
      }

      const planDetails = PLANS[selectedPlan];
      const amount = planDetails.price * 100; // Convert to kobo

      // Initialize Paystack
      // @ts-ignore - PaystackPop is loaded via script
      const handler = window.PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: user.email,
        amount: amount,
        currency: "NGN",
        ref: `${selectedPlan}_${user.id}_${Date.now()}`,
        metadata: {
          custom_fields: [
            {
              display_name: "User ID",
              variable_name: "user_id",
              value: user.id,
            },
            {
              display_name: "Plan",
              variable_name: "plan",
              value: selectedPlan,
            },
          ],
        },
        callback: function(response: any) {
          // Payment successful - save transaction and activate subscription
          console.log("[PAYMENT] Success:", response);
          saveTransaction(user.id, selectedPlan, response.reference, amount / 100)
            .then(() => {
              // Reload page to show updated subscription
              window.location.reload();
            })
            .catch((err) => {
              console.error("[PAYMENT] Save failed:", err);
              setError("Payment successful but activation failed. Contact support.");
              setPaying(false);
            });
        },
        onClose: () => {
          setPaying(false);
        },
      });

      handler.openIframe();
    } catch (err: any) {
      console.error("[PAYMENT] Error:", err);
      setError(err.message || "Payment failed. Please try again.");
      setPaying(false);
    }
  };

  async function saveTransaction(
    userId: string,
    selectedPlan: Plan,
    reference: string,
    amount: number
  ) {
    try {
      // Save transaction to database
      const { error } = await supabase.from("payment_transactions").insert({
        user_id: userId,
        paystack_reference: reference,
        amount: amount,
        currency: "NGN",
        plan: selectedPlan,
        status: "success",
        paid_at: new Date().toISOString(),
      });

      if (error) {
        console.error("[PAYMENT] Failed to save transaction:", error);
      }

      // ✅ IMMEDIATELY activate subscription (since webhooks don't work on localhost)
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + PLANS[selectedPlan].duration);

      const { error: profileError } = await supabase
        .from("user_profiles")
        .update({
          subscription_status: "active",
          subscription_plan: selectedPlan,
          subscription_end_date: endDate.toISOString(),
        })
        .eq("id", userId);

      if (profileError) {
        console.error("[PAYMENT] Failed to update profile:", profileError);
        throw new Error("Subscription activation failed");
      }

      console.log("[PAYMENT] ✅ Subscription activated successfully!");
    } catch (err) {
      console.error("[PAYMENT] Transaction save error:", err);
      throw err;
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Subscription</h1>
        <p className="text-muted-foreground">Manage your subscription and billing</p>
      </div>

      {/* Current Status Card */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Current Status</CardTitle>
            <Badge
              variant={status === "active" ? "default" : "secondary"}
              className={
                status === "active"
                  ? "bg-green-500 hover:bg-green-600"
                  : status === "expired"
                  ? "bg-red-500 hover:bg-red-600"
                  : "bg-gray-500 hover:bg-gray-600"
              }
            >
              {status === "unpaid" ? "No Active Subscription" : status.toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {status === "active" && plan && endDate ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Plan:</span>
                <span className="font-semibold">{PLANS[plan].name}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Expires:</span>
                <span className="font-semibold">{formatEndDate(endDate)}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <p className="font-medium text-amber-900">No active subscription</p>
                <p className="text-sm text-amber-700">
                  Choose a plan below to unlock full access to predictions, trackers, and analytics.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plans */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Available Plans</h2>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {(Object.entries(PLANS) as [Plan, typeof PLANS[Plan]][]).map(([key, planInfo]) => (
            <Card
              key={key}
              className={`relative ${
                plan === key ? "border-primary border-2" : ""
              }`}
            >
              {plan === key && status === "active" && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary">Current Plan</Badge>
                </div>
              )}

              <CardHeader>
                <CardTitle className="text-xl">{planInfo.name}</CardTitle>
                <CardDescription>{planInfo.description}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="text-3xl font-bold">
                  ₦{planInfo.price.toLocaleString()}
                  <span className="text-sm font-normal text-muted-foreground">
                    /{planInfo.duration} days
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span>Full dashboard access</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span>All predictions & analysis</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span>Unlimited trackers</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span>Advanced analytics</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span>Priority support</span>
                  </div>
                </div>

                <Button
                  onClick={() => handlePayment(key)}
                  disabled={paying || (status === "active" && plan === key)}
                  className="w-full"
                  variant={plan === key && status === "active" ? "outline" : "default"}
                >
                  {paying ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : status === "active" && plan === key ? (
                    "Current Plan"
                  ) : (
                    `Subscribe - ₦${planInfo.price.toLocaleString()}`
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Paystack Script */}
      <script src="https://js.paystack.co/v1/inline.js" async />
    </div>
  );
}
