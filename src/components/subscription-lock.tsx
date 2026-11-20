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
        <div className="max-w-md p-8 text-center space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          
          <h3 className="text-2xl font-bold">Premium Feature</h3>
          
          <p className="text-muted-foreground">
            {message}
          </p>

          <div className="pt-4 space-y-3">
            <Button
              onClick={() => navigate({ to: "/dashboard/subscription" })}
              size="lg"
              className="w-full"
            >
              Unlock Full Access
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <p className="text-xs text-muted-foreground">
              Starting from ₦4,227 for 2 weeks
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
