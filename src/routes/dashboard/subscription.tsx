import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CreditCard, Check, AlertCircle, Calendar, Clock, Sparkles } from "lucide-react";
import { useSubscription, formatEndDate } from "@/lib/hooks/useSubscription";
import { getCurrentUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard/subscription")({
  component: SubscriptionPage,
});

// Paystack public key from environment
const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;

// Base prices in USD (same as landing page)
const BASE_PRICES = {
  two_week: 2.59,
  one_month: 4.54, // Already includes 12% discount
};

// Default fallback rates (used if API fails)
const fallbackRates: Record<string, number> = {
  USD: 1,
  NGN: 1630,
};

// Fetch live exchange rates (same as landing page)
async function fetchExchangeRates(): Promise<Record<string, number>> {
  try {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    if (!response.ok) throw new Error('Failed to fetch rates');
    
    const data = await response.json();
    return {
      USD: 1,
      NGN: data.rates.NGN,
    };
  } catch (error) {
    console.warn('[SUBSCRIPTION] Using fallback exchange rates:', error);
    return fallbackRates;
  }
}

type Plan = keyof typeof BASE_PRICES;

function SubscriptionPage() {
  const navigate = useNavigate();
  const { status, plan, endDate, isLoading } = useSubscription();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [exchangeRates, setExchangeRates] = useState(fallbackRates);

  // Fetch exchange rates on mount (same as landing page)
  useEffect(() => {
    fetchExchangeRates().then(rates => setExchangeRates(rates));
  }, []);

  useEffect(() => {
    async function fetchUser() {
      const user = await getCurrentUser();
      if (user) {
        setUserEmail(user.email || "");
      }
    }
    fetchUser();
  }, []);

  // Calculate days remaining for subscription
  const getDaysRemaining = () => {
    if (!endDate) return 0;
    const now = new Date();
    const end = new Date(endDate);
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const daysRemaining = getDaysRemaining();
  const totalDays = plan === "two_week" ? 14 : 30;
  const progressPercentage = totalDays > 0 ? (daysRemaining / totalDays) * 100 : 0;

  // Calculate prices in NGN using current exchange rate
  const PLANS = {
    two_week: {
      name: "2 Weeks",
      priceNGN: Math.round(BASE_PRICES.two_week * exchangeRates.NGN),
      description: "Perfect for trying out",
      duration: 14,
    },
    one_month: {
      name: "1 Month",
      priceNGN: Math.round(BASE_PRICES.one_month * exchangeRates.NGN),
      description: "Best value",
      duration: 30,
      discount: 12,
    },
  };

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
      const amount = planDetails.priceNGN * 100; // Convert to kobo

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
      console.log("[PAYMENT] Saving transaction and activating subscription...");

      // Calculate end date
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + PLANS[selectedPlan].duration);

      // Save transaction record
      const { error: txError } = await supabase
        .from("payment_transactions")
        .insert({
          user_id: userId,
          paystack_reference: reference,
          amount: amount,
          currency: "NGN",
          plan: selectedPlan,
          status: "success",
          paid_at: new Date().toISOString(),
        });

      if (txError) {
        console.error("[PAYMENT] Transaction insert error:", txError);
        throw new Error("Failed to save transaction");
      }

      // Update user profile subscription
      const { error: profileError } = await supabase
        .from("user_profiles")
        .update({
          subscription_status: "active",
          subscription_plan: selectedPlan,
          subscription_end_date: endDate.toISOString(),
        })
        .eq("id", userId);

      if (profileError) {
        console.error("[PAYMENT] Profile update error:", profileError);
        throw new Error("Failed to activate subscription");
      }

      console.log("[PAYMENT] ✅ Subscription activated successfully!");
    } catch (err) {
      console.error("[PAYMENT] Transaction save error:", err);
      throw err;
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold">Subscription</h1>
        <p className="text-sm text-muted-foreground">Manage your subscription and billing</p>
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
            <div className="space-y-4">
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

              {/* Days Remaining Progress Bar */}
              <div className="pt-2">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Time remaining</span>
                  <span className="font-semibold text-foreground">{daysRemaining} days left</span>
                </div>
                <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-green-500 to-primary transition-all duration-500"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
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

        <div className="grid gap-6 md:grid-cols-2 mt-8">
          {(Object.entries(PLANS) as [Plan, typeof PLANS[Plan]][]).map(([key, planInfo]) => {
            const isCurrentPlan = plan === key && status === "active";

            return (
              <div key={key} className="relative">
                {isCurrentPlan && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
                    <Badge className="bg-primary text-primary-foreground shadow-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap">
                      <Sparkles className="w-4 h-4 mr-1.5" />
                      Current Plan
                    </Badge>
                  </div>
                )}
                
                <Card
                  className={`relative h-full ${
                    isCurrentPlan ? "border-2 border-primary shadow-lg shadow-primary/20" : "border-2 border-border"
                  }`}
                >
                  <CardHeader className={isCurrentPlan ? "pt-8" : ""}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-xl mb-1">{planInfo.name}</CardTitle>
                        <CardDescription className="text-sm">
                          {planInfo.description}
                          {planInfo.discount && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                              {planInfo.discount}% OFF
                            </span>
                          )}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="text-3xl font-bold">
                      ₦{planInfo.priceNGN.toLocaleString()}
                      <span className="text-sm font-normal text-muted-foreground ml-1">
                        /{planInfo.duration} days
                      </span>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary flex-shrink-0" />
                        <span>Full dashboard access</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary flex-shrink-0" />
                        <span>All predictions & analysis</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary flex-shrink-0" />
                        <span>Unlimited trackers</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary flex-shrink-0" />
                        <span>Advanced analytics</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary flex-shrink-0" />
                        <span>Priority support</span>
                      </div>
                    </div>

                    <Button
                      onClick={() => handlePayment(key)}
                      disabled={paying || isCurrentPlan}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg hover:shadow-xl transition-all"
                      size="lg"
                    >
                      {paying ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing...
                        </>
                      ) : isCurrentPlan ? (
                        <>
                          <Sparkles className="mr-2 h-4 w-4" />
                          Active
                        </>
                      ) : (
                        `Subscribe - ₦${planInfo.priceNGN.toLocaleString()}`
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </div>

      {/* Paystack Script */}
      <script src="https://js.paystack.co/v1/inline.js" async />
    </div>
  );
}
