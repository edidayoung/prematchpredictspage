import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { signIn, signInWithGoogle } from "@/lib/auth";
import { Loader2, Eye, EyeOff, Mail, Lock, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: 'Sign In | PrematchPredicts — Access Your Dashboard' },
      { name: 'description', content: 'Sign in to your PrematchPredicts account. Access your personalized dashboard, view predictions, track performance, and manage your sports betting strategy.' },
      { property: 'og:title', content: 'Sign In | PrematchPredicts' },
      { property: 'og:description', content: 'Sign in to access your personalized sports prediction dashboard.' },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: 'https://prematchpredictspage.vercel.app/login' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'index, follow' },
    ],
    links: [
      { rel: 'canonical', href: 'https://prematchpredictspage.vercel.app/login' },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [navigatingHome, setNavigatingHome] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });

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

  // Validate password
  const validatePassword = (value: string) => {
    if (!value) {
      setPasswordError("Password is required");
      return false;
    }
    if (value.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return false;
    }
    setPasswordError("");
    return true;
  };

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setTouched({ email: true, password: true });

    // Validate before submission
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isPasswordValid) {
      return;
    }

    setLoading(true);

    const { error: loginError } = await signIn({ email, password });

    if (loginError) {
      // Make error messages user-friendly
      let userMessage = loginError.message;
      
      if (loginError.message.toLowerCase().includes("invalid login credentials")) {
        userMessage = "Incorrect email or password. Please try again.";
      } else if (loginError.message.toLowerCase().includes("email not confirmed")) {
        userMessage = "Please verify your email before logging in.";
      } else if (loginError.message.toLowerCase().includes("rate limit")) {
        userMessage = "Too many login attempts. Please try again in a few minutes.";
      } else if (loginError.message.toLowerCase().includes("user not found")) {
        userMessage = "No account found with this email. Try signing up instead.";
      }
      
      setError(userMessage);
      setLoading(false);
      return;
    }

    // Open dashboard in new tab
    window.open('/dashboard', '_blank');
  }

  async function handleGoogleLogin() {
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
            Welcome Back
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in to your PrematchPredict account
          </p>
        </div>

        <Card className="w-full border-0 shadow-xl">
        <form onSubmit={handleLogin} noValidate>
          <CardContent className="space-y-5 pt-6">
            {/* Global Error Message */}
            {error && (
              <div className="flex items-start gap-3 p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Google Sign In - FIRST */}
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 text-base font-medium hover:bg-secondary/80 transition-all"
              onClick={handleGoogleLogin}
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
                  Or continue with email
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

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>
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
              {passwordError && touched.password && (
                <p className="text-xs text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
                  <AlertCircle className="h-3 w-3" />
                  {passwordError}
                </p>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold" 
              disabled={loading || !!(emailError || passwordError)}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </CardContent>
        </form>

        <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/signup" className="text-primary hover:underline font-medium">
              Sign up
            </Link>
          </p>
        </CardFooter>
      </Card>
      </div>
    </div>
  );
}
