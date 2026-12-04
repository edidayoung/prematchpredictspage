import { supabase } from "@/integrations/supabase/client";

const INACTIVITY_TIMEOUT = 12 * 60 * 60 * 1000;

export interface SignUpData {
  email: string;
  password: string;
  username: string;
}

export interface SignInData {
  email: string;
  password: string;
}

// Track last activity time
export function updateLastActivity() {
  if (typeof window !== "undefined") {
    localStorage.setItem("last_activity", Date.now().toString());
  }
}

// Check if session expired due to inactivity
export function isSessionExpired(): boolean {
  if (typeof window === "undefined") return false;
  
  const lastActivity = localStorage.getItem("last_activity");
  if (!lastActivity) return false;
  
  const now = Date.now();
  const timeSinceActivity = now - parseInt(lastActivity, 10);
  
  return timeSinceActivity > INACTIVITY_TIMEOUT;
}

// Clear activity tracking on logout
function clearActivityTracking() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("last_activity");
  }
}

export async function signUp({ email, password, username }: SignUpData) {
  try {
    // Note: Username uniqueness will be checked by database trigger/constraint
    // We can't check user_profiles here due to RLS policies blocking unauthenticated access
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) return { error };

    // Check if email confirmation is required
    // If user object exists but session is null, email confirmation is required
    if (data.user && !data.session) {
      return { 
        data, 
        error: null,
        needsEmailConfirmation: true 
      };
    }

    return { data, error: null, needsEmailConfirmation: false };
  } catch (error: any) {
    return { error: { message: error.message || "Failed to create account" } };
  }
}

export async function signIn({ email, password }: SignInData) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  // Initialize activity tracking on successful login
  if (data.session) {
    updateLastActivity();
  }

  return { data, error };
}

export async function signOut() {
  clearActivityTracking();
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getCurrentUser() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", userId)
    .single();

  return { data, error };
}

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  // Activity tracking will be initialized after redirect callback
  return { data, error };
}

export async function resetPasswordForEmail(email: string) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  return { data, error };
}

export async function updatePassword(newPassword: string) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  return { data, error };
}

export async function checkUsernameAvailability(username: string, currentUserId: string) {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("id")
    .eq("username", username.toLowerCase())
    .neq("id", currentUserId)
    .maybeSingle();

  if (error) {
    console.error("Error checking username:", error);
    return { available: false, error };
  }

  return { available: !data, error: null };
}

export async function updateUsername(userId: string, newUsername: string) {
  const { data, error } = await supabase
    .from("user_profiles")
    .update({ 
      username: newUsername.toLowerCase(),
      updated_at: new Date().toISOString()
    })
    .eq("id", userId)
    .select()
    .single();

  return { data, error };
}
