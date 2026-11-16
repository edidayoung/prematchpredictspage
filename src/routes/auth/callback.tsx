import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Verifying your email...");

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get the session after email confirmation
        const { data, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("Auth callback error:", sessionError);
          setError("Authentication failed. Please try signing in again.");
          setTimeout(() => navigate({ to: "/login" }), 3000);
          return;
        }

        if (!data.session) {
          setError("No session found. Redirecting to login...");
          setTimeout(() => navigate({ to: "/login" }), 2000);
          return;
        }

        // Check if user_profile exists, if not create it
        setStatus("Setting up your profile...");
        const userId = data.session.user.id;
        const username = data.session.user.user_metadata?.username;

        const { data: profile, error: profileError } = await supabase
          .from("user_profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle();

        // If profile doesn't exist, create it
        if (!profile && !profileError) {
          const { error: insertError } = await supabase
            .from("user_profiles")
            .insert({
              id: userId,
              username: username || data.session.user.email?.split('@')[0] || 'user',
              email: data.session.user.email,
            });

          if (insertError) {
            console.error("Error creating profile:", insertError);
            // If it's a unique constraint error on username, try with a suffix
            if (insertError.message.toLowerCase().includes("unique") || 
                insertError.message.toLowerCase().includes("duplicate")) {
              const randomSuffix = Math.floor(Math.random() * 9999);
              const fallbackUsername = `${username || 'user'}${randomSuffix}`;
              
              const { error: retryError } = await supabase
                .from("user_profiles")
                .insert({
                  id: userId,
                  username: fallbackUsername,
                  email: data.session.user.email,
                });

              if (retryError) {
                console.error("Error creating profile with fallback username:", retryError);
                setError("Failed to create your profile. Please contact support.");
                return;
              }
            } else {
              setError("Failed to create your profile. Please contact support.");
              return;
            }
          }
        }

        // Success - redirect to dashboard
        setStatus("Redirecting to dashboard...");
        setTimeout(() => {
          navigate({ to: "/dashboard" });
        }, 500);

      } catch (err: any) {
        console.error("Unexpected error in auth callback:", err);
        setError("Something went wrong. Please try signing in again.");
        setTimeout(() => navigate({ to: "/login" }), 3000);
      }
    };

    handleCallback();
  }, [navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <p className="text-destructive mb-2 font-medium">{error}</p>
          <p className="text-sm text-muted-foreground">You'll be redirected shortly...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
        <p className="text-muted-foreground">{status}</p>
      </div>
    </div>
  );
}
