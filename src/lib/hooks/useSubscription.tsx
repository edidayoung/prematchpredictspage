import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUser } from "@/lib/auth";

export type SubscriptionStatus = "unpaid" | "active" | "expired" | "cancelled";

export type SubscriptionPlan = "two_week" | "one_month" | null;

export interface UserSubscription {
  status: SubscriptionStatus;
  plan: SubscriptionPlan;
  endDate: string | null;
  isLoading: boolean;
}

/**
 * Hook to check user's subscription status
 * Returns subscription info and loading state
 */
export function useSubscription(): UserSubscription {
  const [status, setStatus] = useState<SubscriptionStatus>("unpaid");
  const [plan, setPlan] = useState<SubscriptionPlan>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchSubscription() {
      try {
        const user = await getCurrentUser();
        
        if (!user) {
          setStatus("unpaid");
          setIsLoading(false);
          return;
        }

        // Fetch user profile with subscription info
        const { data: profile, error } = await supabase
          .from("user_profiles")
          .select("subscription_status, subscription_plan, subscription_end_date")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error("[SUBSCRIPTION] Error fetching profile:", error);
          setStatus("unpaid");
          setIsLoading(false);
          return;
        }

        if (profile) {
          setStatus(profile.subscription_status as SubscriptionStatus);
          setPlan(profile.subscription_plan as SubscriptionPlan);
          setEndDate(profile.subscription_end_date);
        }

        setIsLoading(false);
      } catch (error) {
        console.error("[SUBSCRIPTION] Fatal error:", error);
        setStatus("unpaid");
        setIsLoading(false);
      }
    }

    fetchSubscription();

    // Set up real-time subscription to profile changes
    const channel = supabase
      .channel("user_profile_changes")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "user_profiles",
        },
        (payload) => {
          // Update subscription state when payment comes through
          if (payload.new) {
            setStatus(payload.new.subscription_status as SubscriptionStatus);
            setPlan(payload.new.subscription_plan as SubscriptionPlan);
            setEndDate(payload.new.subscription_end_date);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    status,
    plan,
    endDate,
    isLoading,
  };
}

/**
 * Helper function to check if user has active subscription
 */
export function hasActiveSubscription(status: SubscriptionStatus): boolean {
  return status === "active";
}

/**
 * Helper function to format subscription end date
 */
export function formatEndDate(endDate: string | null): string {
  if (!endDate) return "N/A";
  
  const date = new Date(endDate);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
