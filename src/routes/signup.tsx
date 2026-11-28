import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { signUp, signInWithGoogle } from "@/lib/auth";
import { Loader2, Mail, CheckCircle, Eye, EyeOff, Lock, User, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: 'Sign Up | PrematchPredicts — Create Your Account' },
      { name: 'description', content: 'Join PrematchPredicts today. Create your free account and get access to AI-powered sports predictions, transparent performance tracking, and expert insights.' },
      { property: 'og:title', content: 'Sign Up | PrematchPredicts' },
      { property: 'og:description', content: 'Create your free account and start tracking your predictions with AI-powered insights.' },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: 'https://prematchpredictspage.vercel.app/signup' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'index, follow' },
    ],
    links: [
      { rel: 'canonical', href: 'https://prematchpredictspage.vercel.app/signup' },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showVerificationMessage, setShowVerificationMessage] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [navigatingHome, setNavigatingHome] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [touched, setTouched] = useState({ email: false, username: false, password: false });
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Calculate password strength
  const getPasswordStrength = (value: string) => {
    if (!value) return { strength: 0, label: '', color: '' };
    
    let strength = 0;
    if (value.length >= 8) strength++;
    if (/[A-Z]/.test(value)) strength++;
    if (/[a-z]/.test(value)) strength++;
    if (/[0-9]/.test(value)) strength++;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) strength++;

    if (strength <= 2) return { strength: 1, label: 'Weak', color: 'bg-red-500' };
    if (strength === 3) return { strength: 2, label: 'Fair', color: 'bg-orange-500' };
    if (strength === 4) return { strength: 3, label: 'Good', color: 'bg-yellow-500' };
    return { strength: 4, label: 'Strong', color: 'bg-green-500' };
  };

  // Validate email
  const validateEmail = (value: string) => {
    if (!value) {
      setEmailError("Email is required");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setEmailError("Please enter a valid email");
      return false;
    }
    setEmailError("");
    return true;
  };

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

  // Validate password with strength requirements
  const validatePassword = (value: string) => {
    if (!value) {
      setPasswordError("Password is required");
      return false;
    }
    if (value.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return false;
    }
    if (!/[A-Z]/.test(value)) {
      setPasswordError("Password must contain at least one uppercase letter");
      return false;
    }
    if (!/[a-z]/.test(value)) {
      setPasswordError("Password must contain at least one lowercase letter");
      return false;
    }
    if (!/[0-9]/.test(value)) {
      setPasswordError("Password must contain at least one number");
      return false;
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) {
      setPasswordError("Password must contain at least one special character");
      return false;
    }
    setPasswordError("");
    return true;
  };

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setTouched({ email: true, username: true, password: true });

    // Convert username to lowercase
    const lowercaseUsername = username.toLowerCase();

    // Validate all fields
    const isEmailValid = validateEmail(email);
    const isUsernameValid = validateUsername(lowercaseUsername);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isUsernameValid || !isPasswordValid) {
      return;
    }

    setLoading(true);

    const { error: signupError, needsEmailConfirmation } = await signUp({ 
      email, 
      password, 
      username: lowercaseUsername 
    });

    if (signupError) {
      // Make error messages user-friendly
      let userMessage = signupError.message;
      
      if (signupError.message.toLowerCase().includes("rate limit")) {
        userMessage = "Too many signup attempts. Please try again in a few minutes.";
      } else if (signupError.message.toLowerCase().includes("already registered") || 
                 signupError.message.toLowerCase().includes("user already registered")) {
        userMessage = "This email is already registered. Try logging in instead.";
      } else if (signupError.message.toLowerCase().includes("invalid email")) {
        userMessage = "Please enter a valid email address.";
      } else if (signupError.message.toLowerCase().includes("weak password")) {
        userMessage = "Password is too weak. Use at least 8 characters with letters and numbers.";
      } else if (signupError.message.toLowerCase().includes("username") && 
                 signupError.message.toLowerCase().includes("already")) {
        userMessage = "Username already taken. Please choose another.";
      }
      
      setError(userMessage);
      setLoading(false);
      return;
    }

    // If email confirmation is required, show the verification message
    if (needsEmailConfirmation) {
      setShowVerificationMessage(true);
      setResendCooldown(60); // Start 60 second cooldown
      setLoading(false);
    } else {
      // No email confirmation required - redirect to dashboard
      setLoading(false);
      navigate({ to: "/dashboard" });
    }
  }

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Resend verification email
  async function handleResendEmail() {
    if (resendCooldown > 0 || resending) return;

    setResending(true);
    
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
      });

      if (error) {
        if (error.message.toLowerCase().includes('rate limit') || 
            error.message.toLowerCase().includes('too many')) {
          toast.error("Too many attempts", {
            description: "Please wait a few minutes before requesting another email."
          });
        } else {
          toast.error("Failed to resend email", {
            description: error.message
          });
        }
      } else {
        toast.success("Email sent!", {
          description: "Check your inbox for the verification link."
        });
        setResendCooldown(60); // Reset cooldown
      }
    } catch (err: any) {
      toast.error("Something went wrong", {
        description: "Please try again later."
      });
    } finally {
      setResending(false);
    }
  }

  async function handleGoogleSignup() {
    setError("");
    setLoading(true);
    
    const { error: googleError } = await signInWithGoogle();
    
    if (googleError) {
      let userMessage = googleError.message;
      
      if (googleError.message.toLowerCase().includes("popup")) {
        userMessage = "Google sign-in popup was blocked. Please allow popups and try again.";
      } else if (googleError.message.toLowerCase().includes("closed")) {
        userMessage = "Google sign-in was cancelled. Please try again.";
      }
      
      setError(userMessage);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-muted">
      <div className="w-full max-w-md space-y-6">
        {/* Back to home button - centered above card */}
        <button
          onClick={() => {
            setNavigatingHome(true);
            navigate({ to: "/" });
          }}
          disabled={navigatingHome}
          className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group w-full disabled:opacity-50"
        >
          {navigatingHome ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading...
            </>
          ) : (
            <>
              <svg 
                className="w-4 h-4 transition-transform group-hover:-translate-x-1" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to home
            </>
          )}
        </button>

        {/* Title and description - outside card */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-foreground">
            Create Your Account
          </h1>
          <p className="text-sm text-muted-foreground">
            Join PrematchPredict and start tracking your predictions
          </p>
        </div>

        <Card className="w-full border-0 shadow-xl">
        {showVerificationMessage ? (
          <>
            <CardHeader className="text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                <CheckCircle className="h-10 w-10 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold">Check Your Email</CardTitle>
                <CardDescription className="mt-2">
                  We sent a verification link to
                </CardDescription>
                <p className="font-medium text-foreground mt-1">{email}</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted/50 border border-border rounded-lg space-y-2">
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Verify your email to continue</p>
                    <p className="text-xs text-muted-foreground">
                      Click the link in the email to activate your account. The link expires in 24 hours.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="text-center space-y-3">
                <p className="text-xs text-muted-foreground">
                  Didn't receive the email? Check your spam folder.
                </p>
                
                <Button
                  onClick={handleResendEmail}
                  disabled={resendCooldown > 0 || resending}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  {resending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : resendCooldown > 0 ? (
                    <>Resend in {resendCooldown}s</>
                  ) : (
                    <>Resend Verification Email</>
                  )}
                </Button>
                
                {resendCooldown > 0 && (
                  <p className="text-xs text-muted-foreground">
                    ⏱️ Please wait before requesting another email
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex justify-center">
              <Link to="/login">
                <Button variant="ghost">Already verified? Sign in</Button>
              </Link>
            </CardFooter>
          </>
        ) : (
          <>
            <form onSubmit={handleSignup} noValidate>
          <CardContent className="space-y-5 pt-6">
            {/* Global Error Message */}
            {error && (
              <div className="flex items-start gap-3 p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Google Sign Up - FIRST */}
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 text-base font-medium hover:bg-secondary/80 transition-all"
              onClick={handleGoogleSignup}
              disabled={loading}
            >
              <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </Button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-3 text-muted-foreground font-medium">
                  Or create with email
                </span>
              </div>
            </div>

            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (touched.email) validateEmail(e.target.value);
                  }}
                  onBlur={() => {
                    setTouched(prev => ({ ...prev, email: true }));
                    validateEmail(email);
                  }}
                  disabled={loading}
                  className={`pl-10 h-12 transition-all ${
                    emailError && touched.email
                      ? 'border-destructive focus-visible:ring-destructive'
                      : email && !emailError && touched.email
                      ? 'border-green-500 focus-visible:ring-green-500'
                      : ''
                  }`}
                />
              </div>
              {emailError && touched.email && (
                <p className="text-xs text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
                  <AlertCircle className="h-3 w-3" />
                  {emailError}
                </p>
              )}
            </div>

            {/* Username Field */}
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium">
                Username
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="username"
                  type="text"
                  placeholder="johndoe"
                  value={username}
                  onChange={(e) => {
                    const value = e.target.value.toLowerCase();
                    setUsername(value);
                    if (touched.username) validateUsername(value);
                  }}
                  onBlur={() => {
                    setTouched(prev => ({ ...prev, username: true }));
                    validateUsername(username);
                  }}
                  disabled={loading}
                  minLength={3}
                  maxLength={20}
                  className={`pl-10 h-12 transition-all ${
                    usernameError && touched.username
                      ? 'border-destructive focus-visible:ring-destructive'
                      : username && !usernameError && touched.username
                      ? 'border-green-500 focus-visible:ring-green-500'
                      : ''
                  }`}
                />
              </div>
              {usernameError && touched.username ? (
                <p className="text-xs text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
                  <AlertCircle className="h-3 w-3" />
                  {usernameError}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  3-20 characters, letters, numbers, and underscores only
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (touched.password) validatePassword(e.target.value);
                  }}
                  onBlur={() => {
                    setTouched(prev => ({ ...prev, password: true }));
                    validatePassword(password);
                  }}
                  disabled={loading}
                  minLength={8}
                  className={`pl-10 pr-10 h-12 transition-all ${
                    passwordError && touched.password
                      ? 'border-destructive focus-visible:ring-destructive'
                      : password && !passwordError && touched.password
                      ? 'border-green-500 focus-visible:ring-green-500'
                      : ''
                  }`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
              {/* Password Strength Indicator */}
              {password && (
                <div className="space-y-1 animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1 flex-1 rounded-full transition-all ${
                          getPasswordStrength(password).strength >= level
                            ? getPasswordStrength(password).color
                            : 'bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-xs font-medium ${
                    getPasswordStrength(password).strength === 4 ? 'text-green-600' :
                    getPasswordStrength(password).strength === 3 ? 'text-yellow-600' :
                    getPasswordStrength(password).strength === 2 ? 'text-orange-600' :
                    'text-red-600'
                  }`}>
                    Password strength: {getPasswordStrength(password).label}
                  </p>
                </div>
              )}
              {passwordError && touched.password ? (
                <p className="text-xs text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
                  <AlertCircle className="h-3 w-3" />
                  {passwordError}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Must be 8+ characters with uppercase, lowercase, number & special character
                </p>
              )}
            </div>

            {/* Terms & Conditions Checkbox */}
            <div className="flex items-start gap-3 animate-in fade-in slide-in-from-top-1 duration-300">
              <Checkbox
                id="terms"
                checked={agreedToTerms}
                onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                disabled={loading}
                className="mt-0.5"
              />
              <div className="flex-1">
                <label
                  htmlFor="terms"
                  className="text-sm text-muted-foreground leading-relaxed cursor-pointer"
                >
                  I agree to the{" "}
                  <a
                    href="/legal#terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-medium"
                  >
                    Terms
                  </a>
                  {" "}and{" "}
                  <a
                    href="/legal#privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-medium"
                  >
                    Privacy Policy
                  </a>
                </label>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold" 
              disabled={loading || !!(emailError || usernameError || passwordError) || !agreedToTerms}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </CardContent>
        </form>

        <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline font-medium">
              Log in
            </Link>
          </p>
        </CardFooter>
        </>
        )}
      </Card>
      </div>
    </div>
  );
}
