import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Brand } from '@/components/brand';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/legal')({
  head: () => ({
    meta: [
      { title: 'Legal | PrematchPredicts — Privacy Policy & Terms of Service' },
      { name: 'description', content: 'Read PrematchPredicts Privacy Policy and Terms of Service. Learn about data protection, user rights, and platform usage guidelines.' },
      { property: 'og:title', content: 'Legal | PrematchPredicts' },
      { property: 'og:description', content: 'Privacy Policy and Terms of Service for PrematchPredicts sports prediction platform.' },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: 'https://prematchpredicts.com/legal' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'index, follow' },
    ],
    links: [
      { rel: 'canonical', href: 'https://prematchpredicts.com/legal' },
    ],
  }),
  component: LegalPage,
});

function LegalPage() {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>('privacy');

  // Handle hash navigation on mount
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash === 'privacy' || hash === 'terms') {
      setActiveTab(hash);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Single Sticky Header - Two Rows */}
      <header className="sticky top-0 z-50 bg-background border-b border-border">
        {/* Row 1: Logo | Back Button - Extra Breathing Room */}
        <div className="h-20 sm:h-24 border-b border-border">
          <div className="container mx-auto px-4 sm:px-6 h-full flex items-center justify-between max-w-5xl">
            <a href="/" className="flex items-center h-20 sm:h-24" aria-label="PrematchPredicts home">
              <img 
                src="/Logo.png" 
                alt="PrematchPredicts Logo" 
                className="h-20 sm:h-24 w-auto"
              />
            </a>
            <a 
              href="/" 
              className="flex items-center gap-1.5 px-2 py-1.5 rounded text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </a>
          </div>
        </div>

        {/* Row 2: Tabs */}
        <div className="h-9">
          <div className="container mx-auto px-4 h-full flex items-center max-w-5xl">
            <button
              onClick={() => {
                setActiveTab('privacy');
                window.history.pushState(null, '', '#privacy');
              }}
              className={cn(
                "relative h-full px-3 text-xs sm:text-sm font-medium transition-colors",
                activeTab === 'privacy'
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Privacy Policy
              {activeTab === 'privacy' && (
                <motion.div
                  layoutId="active-tab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </button>
            <button
              onClick={() => {
                setActiveTab('terms');
                window.history.pushState(null, '', '#terms');
              }}
              className={cn(
                "relative h-full px-3 text-xs sm:text-sm font-medium transition-colors",
                activeTab === 'terms'
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Terms of Service
              {activeTab === 'terms' && (
                <motion.div
                  layoutId="active-tab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-4 pt-4 max-w-5xl">
        {activeTab === 'privacy' ? (
          <motion.div
            key="privacy"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="text-xs text-muted-foreground mb-6">Last updated: November 2026</div>
            
            {[
              {
                title: 'Information We Collect',
                content: 'We collect information you provide when creating an account, including your name, email address, and payment details. We also collect usage data such as prediction views, tracker activity, and subscription interactions to improve our services.'
              },
              {
                title: 'How We Use Your Information',
                content: 'Your information is used to provide prediction services, process subscriptions, send pick alerts, and analyze platform performance. We use secure payment processors and do not store complete payment card details on our servers.'
              },
              {
                title: 'Data Security & Retention',
                content: 'We implement industry-standard security measures to protect your data. Personal information is retained while your account is active and for a reasonable period afterward to comply with legal obligations. You may request account deletion at any time.'
              },
              {
                title: 'Third-Party Services',
                content: 'We use third-party services for payment processing, analytics, and email notifications. These providers are bound by their own privacy policies and data protection agreements.'
              },
              {
                title: 'Your Rights',
                content: 'You have the right to access, correct, or delete your personal data. You can manage notification preferences, export your tracker data, and request a copy of information we hold about you by contacting support.'
              },
              {
                title: 'Cookies & Tracking',
                content: 'We use cookies to maintain your session, remember preferences, and analyze site usage. You can control cookie settings through your browser, though some features may not function properly if cookies are disabled.'
              }
            ].map((item, index) => (
              <div key={index} className="pb-6 border-b border-border last:border-0">
                <h2 className="text-lg font-semibold text-primary mb-3">{item.title}</h2>
                <p className="text-foreground/90 leading-relaxed text-sm sm:text-base">{item.content}</p>
              </div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="terms"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="text-xs text-muted-foreground mb-6">Last updated: November 2026</div>
            
            {[
              {
                title: 'Acceptance of Terms',
                content: 'By accessing PrematchPredicts, you agree to these terms. Our service provides sports betting predictions for informational and entertainment purposes. You must be 18+ and legally permitted to access betting-related content in your jurisdiction.'
              },
              {
                title: 'Service Description',
                content: 'PrematchPredicts offers AI-generated sports predictions, performance tracking tools, and analytics. We are NOT a bookmaker and do not accept bets. All predictions are estimates based on data analysis and carry inherent uncertainty.'
              },
              {
                title: 'No Guarantees',
                content: 'Predictions are not guarantees. Past performance does not indicate future results. All betting involves risk of loss. You are solely responsible for any betting decisions and their consequences.',
                highlight: true
              },
              {
                title: 'Subscription & Billing',
                content: 'Subscriptions renew automatically. You may cancel at any time, and access continues until the end of your billing period. Refunds are provided within the first 7 days if no predictions have been accessed.'
              },
              {
                title: 'Responsible Betting',
                content: 'Only bet what you can afford to lose. Never chase losses. Set limits and take breaks. If you have a gambling problem, seek help from organizations like the National Council on Problem Gambling (1-800-522-4700).'
              },
              {
                title: 'Account Usage',
                content: 'You are responsible for maintaining account security. Sharing login credentials is prohibited. We reserve the right to suspend accounts that violate terms, engage in abuse, or attempt to manipulate our systems.'
              },
              {
                title: 'Limitation of Liability',
                content: 'PrematchPredicts is provided "as is" without warranties. We are not liable for losses resulting from predictions, service interruptions, or third-party actions. Maximum liability is limited to subscription fees paid in the past 12 months.'
              },
              {
                title: 'Intellectual Property',
                content: 'All content, predictions, analytics, and platform design are proprietary to PrematchPredicts. You may use predictions for personal betting decisions but may not resell, redistribute, or commercially exploit our content.'
              }
            ].map((item, index) => (
              <div 
                key={index} 
                className={cn(
                  "pb-6 border-b last:border-0",
                  item.highlight ? "border-primary/30" : "border-border"
                )}
              >
                <h2 className="text-lg font-semibold text-primary mb-3">{item.title}</h2>
                <p className={cn(
                  "leading-relaxed text-sm sm:text-base",
                  item.highlight ? "text-foreground font-medium" : "text-foreground/90"
                )}>{item.content}</p>
              </div>
            ))}
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-12">
        <div className="container mx-auto px-4 py-6 max-w-5xl text-center">
          <p className="text-sm text-muted-foreground">© 2026 PrematchPredicts. All rights reserved.</p>
          <p className="text-xs mt-2"><span className="text-primary font-semibold">18+ · Play responsibly</span></p>
        </div>
      </footer>
    </div>
  );
}

