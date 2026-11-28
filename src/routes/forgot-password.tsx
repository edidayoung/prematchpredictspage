import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { resetPasswordForEmail } from "@/lib/auth";
import { Loader2, CheckCircle, Mail, AlertCircle, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState(false);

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

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setTouched(true);

    if (!validateEmail(email)) {
      return;
    }

    setLoading(true);

    const { error: resetError } = await resetPasswordForEmail(email);

    if (resetError) {
      let userMessage = resetError.message;
      
      if (resetError.message.toLowerCase().includes("rate limit")) {
        userMessage = "Too many password reset attempts. Please try again in a few minutes.";
      } else if (resetError.message.toLowerCase().includes("user not found")) {
        userMessage = "No account found with this email address.";
      } else if (resetError.message.toLowerCase().includes("invalid email")) {
        userMessage = "Please enter a valid email address.";
      }
      
      setError(userMessage);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-muted">
        <Card className="w-full max-w-md border-0 shadow-xl">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold">Check Your Email</CardTitle>
              <CardDescription className="mt-2">
                We sent a password reset link to
              </CardDescription>
              <p className="font-medium text-foreground mt-1">{email}</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-muted/50 border border-border rounded-lg space-y-2">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Click the link to reset your password</p>
                  <p className="text-xs text-muted-foreground">
                    The link will expire in 1 hour. Check your spam folder if you don't see it.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center">
            <Link to="/login">
              <Button variant="outline" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Login
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-muted">
      <div className="w-full max-w-md space-y-6">
        {/* Title and description */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-foreground">
            Reset Password
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        <Card className="w-full border-0 shadow-xl">
          <form onSubmit={handleResetPassword} noValidate>
            <CardContent className="space-y-5 pt-6">
              {/* Global Error Message */}
              {error && (
                <div className="flex items-start gap-3 p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                  <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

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
                      if (touched) validateEmail(e.target.value);
                    }}
                    onBlur={() => {
                      setTouched(true);
                      validateEmail(email);
                    }}
                    disabled={loading}
                    className={`pl-10 h-12 transition-all ${
                      emailError && touched
                        ? 'border-destructive focus-visible:ring-destructive'
                        : email && !emailError && touched
                        ? 'border-green-500 focus-visible:ring-green-500'
                        : ''
                    }`}
                  />
                </div>
                {emailError && touched && (
                  <p className="text-xs text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
                    <AlertCircle className="h-3 w-3" />
                    {emailError}
                  </p>
                )}
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-base font-semibold" 
                disabled={loading || !!emailError}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Sending reset link...
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </Button>
            </CardContent>
          </form>

          <CardFooter className="flex justify-center">
            <Link to="/login" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-2">
              <ArrowLeft className="h-3 w-3" />
              Back to Login
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
