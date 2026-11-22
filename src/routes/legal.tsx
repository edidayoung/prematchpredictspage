import { createFileRoute } from '@tanstack/react-router';
import { Brand } from '@/components/brand';

export const Route = createFileRoute('/legal')({
  component: LegalPage,
});

function LegalPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Simple Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <Brand />
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Privacy Policy */}
        <section id="privacy" className="mb-16">
          <h1 className="text-4xl font-bold text-foreground mb-2">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground mb-8">Last updated: November 2026</p>

          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Information We Collect</h2>
              <p className="text-foreground leading-relaxed">
                We collect information you provide when creating an account, including your name, email address, and payment details. We also collect usage data such as prediction views, tracker activity, and subscription interactions to improve our services.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">How We Use Your Information</h2>
              <p className="text-foreground leading-relaxed">
                Your information is used to provide prediction services, process subscriptions, send pick alerts, and analyze platform performance. We use secure payment processors and do not store complete payment card details on our servers.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Data Security & Retention</h2>
              <p className="text-foreground leading-relaxed">
                We implement industry-standard security measures to protect your data. Personal information is retained while your account is active and for a reasonable period afterward to comply with legal obligations. You may request account deletion at any time.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Third-Party Services</h2>
              <p className="text-foreground leading-relaxed">
                We use third-party services for payment processing, analytics, and email notifications. These providers are bound by their own privacy policies and data protection agreements.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Your Rights</h2>
              <p className="text-foreground leading-relaxed">
                You have the right to access, correct, or delete your personal data. You can manage notification preferences, export your tracker data, and request a copy of information we hold about you by contacting support.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Cookies & Tracking</h2>
              <p className="text-foreground leading-relaxed">
                We use cookies to maintain your session, remember preferences, and analyze site usage. You can control cookie settings through your browser, though some features may not function properly if cookies are disabled.
              </p>
            </div>
          </div>
        </section>

        {/* Divider */}
        <hr className="border-border my-16" />

        {/* Terms of Service */}
        <section id="terms">
          <h1 className="text-4xl font-bold text-foreground mb-2">Terms of Service</h1>
          <p className="text-sm text-muted-foreground mb-8">Last updated: November 2026</p>

          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Acceptance of Terms</h2>
              <p className="text-foreground leading-relaxed">
                By accessing PrematchPredicts, you agree to these terms. Our service provides sports betting predictions for informational and entertainment purposes. You must be 18+ and legally permitted to access betting-related content in your jurisdiction.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Service Description</h2>
              <p className="text-foreground leading-relaxed">
                PrematchPredicts offers AI-generated sports predictions, performance tracking tools, and analytics. We are NOT a bookmaker and do not accept bets. All predictions are estimates based on data analysis and carry inherent uncertainty.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">No Guarantees</h2>
              <p className="text-foreground leading-relaxed font-semibold">
                Predictions are not guarantees. Past performance does not indicate future results. All betting involves risk of loss. You are solely responsible for any betting decisions and their consequences.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Subscription & Billing</h2>
              <p className="text-foreground leading-relaxed">
                Subscriptions renew automatically. You may cancel at any time, and access continues until the end of your billing period. Refunds are provided within the first 7 days if no predictions have been accessed.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Responsible Betting</h2>
              <p className="text-foreground leading-relaxed">
                Only bet what you can afford to lose. Never chase losses. Set limits and take breaks. If you have a gambling problem, seek help from organizations like the National Council on Problem Gambling (1-800-522-4700).
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Account Usage</h2>
              <p className="text-foreground leading-relaxed">
                You are responsible for maintaining account security. Sharing login credentials is prohibited. We reserve the right to suspend accounts that violate terms, engage in abuse, or attempt to manipulate our systems.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Limitation of Liability</h2>
              <p className="text-foreground leading-relaxed">
                PrematchPredicts is provided "as is" without warranties. We are not liable for losses resulting from predictions, service interruptions, or third-party actions. Maximum liability is limited to subscription fees paid in the past 12 months.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-3">Intellectual Property</h2>
              <p className="text-foreground leading-relaxed">
                All content, predictions, analytics, and platform design are proprietary to PrematchPredicts. You may use predictions for personal betting decisions but may not resell, redistribute, or commercially exploit our content.
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-border text-center text-sm text-muted-foreground">
          <p>© 2026 PrematchPredicts. All rights reserved.</p>
          <p className="mt-2">18+ · Play responsibly</p>
        </footer>
      </main>
    </div>
  );
}
