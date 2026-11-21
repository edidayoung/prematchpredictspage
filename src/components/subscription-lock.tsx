import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Lock, ArrowRight } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useSubscription, hasActiveSubscription } from "@/lib/hooks/useSubscription";

interface SubscriptionLockProps {
  children: ReactNode;
  message?: string;
  blurContent?: boolean;
}

/**
 * Wrapper component that locks content for unpaid users
 * Shows overlay with upgrade button
 */
export function SubscriptionLock({
  children,
  message = "Subscribe to unlock this feature",
  blurContent = true,
}: SubscriptionLockProps) {
  const navigate = useNavigate();
  const { status, isLoading } = useSubscription();

  // Show loading state
  if (isLoading) {
    return (
      <div className="relative">
        <div className={blurContent ? "blur-sm pointer-events-none" : ""}>
          {children}
        </div>
        <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  // If user has active subscription, show content normally
  if (hasActiveSubscription(status)) {
    return <>{children}</>;
  }

  // User doesn't have subscription - show locked overlay
  return (
    <div className="relative">
      <div className={blurContent ? "blur-md pointer-events-none select-none" : "opacity-30 pointer-events-none"}>
        {children}
      </div>

      {/* Lock Overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-background/80 via-background/90 to-background/95 backdrop-blur-sm">
        <div className="max-w-md p-8 text-center space-y-6">
          <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ring-4 ring-primary/10 shadow-lg shadow-primary/20">
            <Lock className="w-10 h-10 text-primary" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-3xl font-bold bg-gradient-to-r from-primary via-primary to-primary/80 bg-clip-text text-transparent">
              Subscribe to View Pick
            </h3>
            
            <p className="text-base text-muted-foreground">
              Get full access to today's prediction with detailed analysis and odds
            </p>
          </div>

          <div className="pt-2">
            <Button
              onClick={() => navigate({ to: "/dashboard/subscription" })}
              size="lg"
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-lg h-14 shadow-2xl shadow-primary/50 hover:shadow-primary/70 transition-all duration-300 hover:scale-[1.02] group relative overflow-hidden"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
              <span className="relative flex items-center justify-center gap-2">
                Unlock Now
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform animate-pulse" />
              </span>
            </Button>

            <p className="text-sm text-muted-foreground mt-4 font-medium">
              Starting from <span className="text-primary font-bold">₦4,227</span> for 2 weeks
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
