import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, User as UserIcon, Mail, Calendar, Crown, Check, AlertCircle, Sparkles, X } from "lucide-react";
import { getCurrentUser, checkUsernameAvailability } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useSubscription, formatEndDate } from "@/lib/hooks/useSubscription";

export const Route = createFileRoute("/dashboard/profile")({
  component: ProfilePage,
});

interface UserProfile {
  id: string;
  username: string;
  email: string | null;
  subscription_status: string;
  subscription_plan: string | null;
  subscription_end_date: string | null;
  created_at: string;
  username_last_updated: string | null;
}

function ProfilePage() {
  const { status, plan, endDate } = useSubscription();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [originalUsername, setOriginalUsername] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [touched, setTouched] = useState(false);
  const [canEditUsername, setCanEditUsername] = useState(true);
  const [daysUntilNextUpdate, setDaysUntilNextUpdate] = useState(0);
  const [showUsernameWarning, setShowUsernameWarning] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      try {
        setIsLoading(true);
        const user = await getCurrentUser();
        
        if (!user) {
          window.location.href = "/login";
          return;
        }

        const { data: profileData, error } = await supabase
          .from("user_profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error("Error fetching profile:", error);
          toast.error("Failed to load profile");
          return;
        }

        const profileWithEmail = {
          ...profileData,
          email: user.email,
        };

        setProfile(profileWithEmail);
        setUsername(profileData.username);
        setOriginalUsername(profileData.username);

        // Check if user can edit username (28 days restriction)
        if (profileData.username_last_updated) {
          const lastUpdated = new Date(profileData.username_last_updated);
          const now = new Date();
          const daysSinceUpdate = Math.floor((now.getTime() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24));
          const daysRemaining = 28 - daysSinceUpdate;

          if (daysRemaining > 0) {
            setCanEditUsername(false);
            setDaysUntilNextUpdate(daysRemaining);
          } else {
            setCanEditUsername(true);
          }
        } else {
          // First time, can edit
          setCanEditUsername(true);
        }
      } catch (error) {
        console.error("Error:", error);
        toast.error("Something went wrong");
      } finally {
        setIsLoading(false);
      }
    }

    fetchProfile();
  }, []);

  // Validate username
  const validateUsername = (value: string) => {
    if (!value) {
      setUsernameError("Username is required");
      return false;
    }
    if (value.length < 3 || value.length > 20) {
      setUsernameError("Username must be 3-20 characters");
      return false;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(value)) {
      setUsernameError("Only letters, numbers, and underscores");
      return false;
    }
    setUsernameError("");
    return true;
  };

  // Check username availability with debounce
  useEffect(() => {
    if (!isEditing || !touched) return;
    if (username === originalUsername) {
      setUsernameAvailable(null);
      setUsernameError("");
      return;
    }

    if (!validateUsername(username)) {
      setUsernameAvailable(null);
      return;
    }

    const checkAvailability = async () => {
      setIsCheckingUsername(true);
      
      const { available, error } = await checkUsernameAvailability(username, profile?.id || "");
      
      if (error) {
        setUsernameError("Failed to check availability");
        setUsernameAvailable(null);
      } else if (!available) {
        setUsernameError("Username is already taken");
        setUsernameAvailable(false);
      } else {
        setUsernameError("");
        setUsernameAvailable(true);
      }
      
      setIsCheckingUsername(false);
    };

    const timer = setTimeout(checkAvailability, 500);
    return () => clearTimeout(timer);
  }, [username, isEditing, profile?.id, originalUsername, touched]);

  const handleSaveUsername = async () => {
    if (!profile) return;
    
    setTouched(true);

    // Check if user can edit
    if (!canEditUsername) {
      toast.error(`You can update your username in ${daysUntilNextUpdate} days`);
      return;
    }

    // Don't save if username hasn't changed
    if (username === originalUsername) {
      setIsEditing(false);
      return;
    }

    // Validate before saving
    if (!validateUsername(username)) {
      return;
    }

    // Check if available
    if (usernameAvailable !== true) {
      return;
    }

    setIsSaving(true);

    try {
      // Update username with timestamp
      const { error } = await supabase
        .from("user_profiles")
        .update({ 
          username: username.toLowerCase(),
          username_last_updated: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq("id", profile.id);

      if (error) {
        console.error("Error updating username:", error);
        
        if (error.message?.toLowerCase().includes("unique") || 
            error.message?.toLowerCase().includes("duplicate")) {
          setUsernameError("Username is already taken");
        } else {
          toast.error("Failed to update username");
        }
        return;
      }

      // Success!
      setOriginalUsername(username);
      setIsEditing(false);
      setUsernameAvailable(null);
      setTouched(false);
      setCanEditUsername(false);
      setDaysUntilNextUpdate(28);
      
      toast.success("Username updated successfully!", {
        description: `You can change it again in 28 days`,
      });

      // Update the profile state
      setProfile({ 
        ...profile, 
        username,
        username_last_updated: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error:", error);
      toast.error("Something went wrong");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setUsername(originalUsername);
    setIsEditing(false);
    setUsernameError("");
    setUsernameAvailable(null);
    setTouched(false);
  };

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Failed to load profile. Please refresh the page.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 max-w-7xl">
      {/* Page Header - Consistent with other pages */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold">Profile</h1>
        <p className="text-sm text-muted-foreground">Manage your account information and preferences</p>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Account Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Combined Username + Email Card */}
          <div className="bg-card border border-border rounded-lg p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-foreground mb-1">Account Information</h3>
                <p className="text-sm text-muted-foreground">Your personal details and preferences</p>
              </div>

              {/* User Display Section */}
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 border-2 border-primary/20 flex items-center justify-center">
                    <span className="text-2xl font-bold text-primary">
                      {username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  {status === "active" && (
                    <div className="absolute -bottom-1 -right-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full p-1 shadow-lg">
                      <Crown className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-lg font-bold text-foreground">@{username}</h2>
                    {status === "active" && (
                      <Badge className="bg-gradient-to-r from-cyan-400 to-blue-500 text-white border-0 shadow-lg shadow-cyan-500/50 px-2 py-0.5 text-xs font-bold">
                        PRO
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Joined {new Date(profile.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {/* Username Section */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <UserIcon className="h-4 w-4 text-muted-foreground" />
                      Username
                    </Label>
                    {!isEditing && canEditUsername && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsEditing(true)}
                        className="text-primary hover:text-primary hover:bg-primary/10"
                      >
                        Edit
                      </Button>
                    )}
                    {!canEditUsername && (
                      <span className="text-xs text-muted-foreground">
                        Can edit in {daysUntilNextUpdate} days
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium text-sm">
                        @
                      </div>
                      <Input
                        type="text"
                        value={username}
                        onChange={(e) => {
                          const value = e.target.value.toLowerCase();
                          setUsername(value);
                          setTouched(true);
                        }}
                        disabled={!isEditing || isSaving || !canEditUsername}
                        className={`pl-8 h-11 ${
                          isEditing && touched && usernameError
                            ? 'border-destructive focus-visible:ring-destructive'
                            : isEditing && touched && usernameAvailable === true
                            ? 'border-green-500 focus-visible:ring-green-500'
                            : ''
                        }`}
                      />
                      {isEditing && isCheckingUsername && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                      )}
                      {isEditing && touched && !isCheckingUsername && usernameAvailable === true && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <Check className="h-4 w-4 text-green-500" />
                        </div>
                      )}
                      {isEditing && touched && !isCheckingUsername && usernameAvailable === false && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <AlertCircle className="h-4 w-4 text-destructive" />
                        </div>
                      )}
                    </div>

                    {!canEditUsername && showUsernameWarning && (
                      <div className="relative p-3 pr-8 bg-amber-50 border border-amber-200 rounded-lg">
                        <p className="text-xs text-amber-600 flex items-start gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span>You can update your username once every 28 days. Next update available in {daysUntilNextUpdate} days.</span>
                        </p>
                        <button
                          onClick={() => setShowUsernameWarning(false)}
                          className="absolute top-2 right-2 p-1 hover:bg-amber-100 rounded transition-colors"
                          aria-label="Dismiss"
                        >
                          <X className="h-3.5 w-3.5 text-amber-600" />
                        </button>
                      </div>
                    )}

                    {isEditing && usernameError && touched && (
                      <p className="text-xs text-destructive flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {usernameError}
                      </p>
                    )}
                    {isEditing && !usernameError && touched && usernameAvailable === true && (
                      <p className="text-xs text-green-600 flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5" />
                        Username is available!
                      </p>
                    )}
                    {!isEditing && canEditUsername && (
                      <p className="text-xs text-muted-foreground">
                        3-20 characters, letters, numbers, and underscores only
                      </p>
                    )}

                    {isEditing && (
                      <div className="flex gap-2 pt-1">
                        <Button
                          onClick={handleSaveUsername}
                          disabled={isSaving || !!usernameError || usernameAvailable !== true || username === originalUsername}
                          size="sm"
                          className="bg-primary hover:bg-primary/90"
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            "Save Changes"
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleCancelEdit}
                          disabled={isSaving}
                          size="sm"
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-border"></div>

                {/* Email Section */}
                <div>
                  <Label className="text-sm font-medium flex items-center gap-2 mb-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    Email Address
                  </Label>
                  <Input
                    type="email"
                    value={profile.email || ""}
                    disabled
                    className="bg-muted/30 cursor-not-allowed h-11"
                  />
                </div>
              </div>
            </div>
        </div>

        {/* Right Column - Subscription */}
        <div className="lg:col-span-1">
            <div className="bg-card border border-border rounded-lg p-6 sticky top-4">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-foreground">Subscription</h3>
                <p className="text-sm text-muted-foreground">Your current plan</p>
              </div>

              {status === "active" && plan && endDate ? (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <Sparkles className="h-5 w-5 text-primary" />
                      <Badge className="bg-green-500 hover:bg-green-600 text-xs">Active</Badge>
                    </div>
                    <p className="text-2xl font-bold text-primary mb-1">
                      {plan === "two_week" ? "2 Weeks" : "1 Month"}
                    </p>
                    <p className="text-xs text-muted-foreground mb-4">
                      Expires {formatEndDate(endDate)}
                    </p>

                    {/* Days Remaining Progress Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Time remaining</span>
                        <span className="font-semibold text-foreground">{daysRemaining} days</span>
                      </div>
                      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-green-500 to-primary transition-all duration-500"
                          style={{ width: `${progressPercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      ✓ Full dashboard access<br/>
                      ✓ All predictions & analysis<br/>
                      ✓ Unlimited trackers<br/>
                      ✓ Advanced analytics
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-amber-600 mb-2" />
                    <p className="text-sm text-amber-900 font-medium mb-1">No active plan</p>
                    <p className="text-xs text-amber-700">
                      Subscribe to unlock all features
                    </p>
                  </div>

                  <Button
                    onClick={() => window.location.href = "/dashboard/subscription"}
                    className="w-full bg-primary hover:bg-primary/90"
                  >
                    View Plans
                  </Button>
                </div>
              )}
            </div>
          </div>
      </div>
    </div>
  );
}
