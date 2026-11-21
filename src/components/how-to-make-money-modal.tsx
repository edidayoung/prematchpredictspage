import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  Shield, 
  BarChart3, 
  Wallet, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  AlertCircle,
  Zap,
  Target,
  Calendar,
  PlayCircle,
  Lock,
  CreditCard
} from "lucide-react";
import { useSubscription, hasActiveSubscription } from "@/lib/hooks/useSubscription";
import { useNavigate } from "@tanstack/react-router";

interface HowToMakeMoneyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HowToMakeMoneyModal({ open, onOpenChange }: HowToMakeMoneyModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: "Step 0: Subscribe First!",
      icon: CreditCard,
      content: (
        <div className="space-y-4">
          <div className="p-6 bg-gradient-to-br from-primary/20 to-primary/10 border-2 border-primary/40 rounded-lg text-center">
            <CreditCard className="w-16 h-16 text-primary mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-2">Subscribe to Get Started</h3>
            <p className="text-base text-muted-foreground">
              Before you can start making money, you need an active subscription to unlock full access.
            </p>
          </div>

          <div className="p-4 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-lg">
            <h4 className="font-semibold text-cyan-600 mb-3 flex items-center gap-2">
              <Lock className="w-4 h-4" />
              What You'll Unlock:
            </h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Daily Picks:</span> Access to all predictions and analysis posted daily at 1:00 AM
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Edidangle Trackers:</span> Create unlimited profit trackers with progressive staking system
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Full Results Access:</span> View all historical results and performance data
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Auto-Settlement:</span> Trackers automatically settle when games finish
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-lg">
            <h4 className="font-semibold text-green-600 mb-3">Affordable Plans:</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
                <div>
                  <p className="font-semibold">2 Weeks</p>
                  <p className="text-muted-foreground">Perfect for trying out</p>
                </div>
                <span className="font-bold text-lg text-green-600">₦3,504</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
                <div>
                  <p className="font-semibold">1 Month</p>
                  <p className="text-muted-foreground">Best value - Save 12%</p>
                </div>
                <span className="font-bold text-lg text-green-600">₦6,142</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <p className="text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                Go to the <span className="font-semibold">Subscription</span> tab in the sidebar to choose your plan and start making money today!
              </span>
            </p>
          </div>
        </div>
      )
    },
    {
      title: "Welcome to PrematchPredicts!",
      icon: Target,
      content: (
        <div className="space-y-4">
          <p className="text-base leading-relaxed">
            You're about to learn how to make consistent profits using our platform. This is a proven system designed to build steady income.
          </p>
          
          <div className="p-4 bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-lg">
            <h4 className="font-semibold text-green-600 mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Platform Overview
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <BarChart3 className="w-4 h-4 mt-0.5 text-green-600 shrink-0" />
                <div>
                  <span className="font-semibold">Overview:</span> Your personal stats and platform performance
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 mt-0.5 text-green-600 shrink-0" />
                <div>
                  <span className="font-semibold">Edidangle:</span> Your money-making machine (we'll explain this!)
                </div>
              </div>
              <div className="flex items-start gap-2">
                <TrendingUp className="w-4 h-4 mt-0.5 text-green-600 shrink-0" />
                <div>
                  <span className="font-semibold">Results:</span> Past results and verified performance
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "What is Edidangle?",
      icon: Shield,
      content: (
        <div className="space-y-4">
          <p className="text-base leading-relaxed">
            <span className="font-bold text-green-600">Edidangle</span> is a progressive staking system designed to protect your capital and maximize profits.
          </p>

          <div className="p-4 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-lg">
            <h4 className="font-semibold text-blue-600 mb-3">How It Works:</h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</div>
                <div>
                  <span className="font-semibold">Progressive Recovery System:</span> Our algorithm ensures consistent profitability. When losses occur over multiple days, the system automatically calculates and adjusts stakes to recover:
                  <ul className="list-disc ml-6 mt-1 space-y-1">
                    <li>All your stakes from those previous days</li>
                    <li>The profits you should have made</li>
                    <li>PLUS profit for the current day</li>
                  </ul>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</div>
                <div>
                  When you <span className="font-semibold text-green-600">WIN</span>, everything resets and you start fresh
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">3</div>
                <div>
                  The system <span className="font-semibold">automatically adjusts</span> your stake levels to protect you
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-lg">
            <p className="text-sm flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <span>
                <span className="font-semibold text-green-700">Mathematical Advantage:</span> The progressive staking system is designed to maintain profitability over time, regardless of short-term variance.
              </span>
            </p>
          </div>
        </div>
      )
    },
    {
      title: "Step-by-Step: Make Money",
      icon: Wallet,
      content: (
        <div className="space-y-4">
          <p className="text-base leading-relaxed">
            Follow these simple steps daily to start making money:
          </p>

          <div className="space-y-3">
            {[
              {
                step: "1",
                title: "Deposit to Your Sportsbook",
                desc: "Based on the tracker you create in Edidangle, deposit the required amount to your sportsbook account (Bet9ja, SportyBet, etc.)",
                color: "purple"
              },
              {
                step: "2",
                title: "Log In Daily at 1:00 AM",
                desc: "Every day at 1:00 AM, log into PrematchPredicts to see your daily picks. The games will be ready and waiting for you. (This process will be automated soon in our next release!)",
                color: "blue",
                highlight: true
              },
              {
                step: "3",
                title: "Play the Games on Your Sportsbook",
                desc: "Take the games shown in 'Daily Picks' and place them on your sportsbook maker. Use the stake amount shown in your tracker. (Soon, you won't have to do this manually - we're automating it!)",
                color: "green"
              },
              {
                step: "4",
                title: "Wait for Auto-Settlement",
                desc: "The Edidangle tracker automatically settles games as results come in. You don't need to do anything manually!",
                color: "orange"
              },
              {
                step: "5",
                title: "Repeat Daily & Win Consistently",
                desc: "Be consistent! Log in at 1:00 AM every day, play your games, and watch your profits grow steadily.",
                color: "pink"
              },
            ].map((item) => (
              <div 
                key={item.step}
                className={`p-4 rounded-lg border-2 ${
                  item.highlight 
                    ? 'bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-green-500/50' 
                    : 'bg-muted/30 border-border'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                    item.color === 'purple' ? 'bg-purple-500 text-white' :
                    item.color === 'blue' ? 'bg-blue-500 text-white' :
                    item.color === 'green' ? 'bg-green-500 text-white' :
                    item.color === 'orange' ? 'bg-orange-500 text-white' :
                    'bg-pink-500 text-white'
                  }`}>
                    {item.step}
                  </div>
                  <div className="flex-1">
                    <h5 className="font-semibold mb-1">{item.title}</h5>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    },
    {
      title: "Key Timing & Best Practices",
      icon: Clock,
      content: (
        <div className="space-y-4">
          <div className="p-4 bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-2 border-green-500/40 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-5 h-5 text-green-600" />
              <h4 className="font-bold text-green-600 text-lg">Daily Schedule</h4>
            </div>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-background/50 rounded-lg">
                <Clock className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-base">1:00 AM - Check & Play</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Log into the platform, view your daily picks, and place them on your sportsbook
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-background/50 rounded-lg">
                <PlayCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-base">Throughout the Day</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Games settle automatically. You can check results anytime in the Results tab
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-lg">
            <h4 className="font-semibold text-blue-600 mb-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Best Practices for Success
            </h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                <span><span className="font-semibold">Be Consistent:</span> Don't skip days. The system works best with daily participation</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                <span><span className="font-semibold">Follow the Stakes:</span> Always use the stake amount shown in your Edidangle tracker</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                <span><span className="font-semibold">Track Your Progress:</span> Monitor your stats in the Overview section</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                <span><span className="font-semibold">Trust the System:</span> Edidangle is designed to make you money no matter what</span>
              </li>
            </ul>
          </div>

          <div className="p-4 bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-lg">
            <p className="text-sm flex items-start gap-2">
              <Zap className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
              <span>
                <span className="font-semibold text-green-700">Smart Play:</span> Start with an amount you're comfortable investing. As you see profits, you can always scale up and create more trackers!
              </span>
            </p>
          </div>
        </div>
      )
    },
    {
      title: "You're Ready! Let's Go!",
      icon: CheckCircle2,
      content: (
        <div className="space-y-4">
          <div className="p-6 bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-2 border-green-500/50 rounded-lg text-center">
            <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-2">You're All Set!</h3>
            <p className="text-base text-muted-foreground">
              You now understand how to make money on PrematchPredicts
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-4 bg-muted/50 rounded-lg border border-border">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                Next Steps:
              </h4>
              <ol className="space-y-2 text-sm list-decimal list-inside">
                <li>Go to <span className="font-semibold text-green-600">Edidangle</span> and create your first tracker</li>
                <li>Deposit the required amount to your sportsbook</li>
                <li>Set a daily reminder for 1:00 AM</li>
                <li>Start making consistent profits!</li>
              </ol>
            </div>

            <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <p className="text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Need help? Click the <span className="font-semibold">"Help Me"</span> button in the sidebar anytime to review this guide.
                </span>
              </p>
            </div>
          </div>
        </div>
      )
    }
  ];

  const currentStepData = steps[currentStep];
  const StepIcon = currentStepData.icon;
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  const handleNext = () => {
    if (!isLastStep) {
      setCurrentStep(prev => prev + 1);
    } else {
      // Mark as seen in localStorage
      localStorage.setItem('hasSeenMoneyGuide', 'true');
      onOpenChange(false);
      // Reset to first step for next time
      setTimeout(() => setCurrentStep(0), 300);
    }
  };

  const handlePrevious = () => {
    if (!isFirstStep) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem('hasSeenMoneyGuide', 'true');
    onOpenChange(false);
    setTimeout(() => setCurrentStep(0), 300);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-3xl max-h-[85vh] flex flex-col p-0">
        <div className="sticky top-0 z-10 bg-background border-b p-6 pb-4">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <StepIcon className="w-6 h-6 text-primary" />
              </div>
              <DialogTitle className="text-2xl">{currentStepData.title}</DialogTitle>
            </div>
            <div className="flex items-center gap-2 pt-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 flex-1 rounded-full transition-all ${
                    index === currentStep
                      ? 'bg-primary'
                      : index < currentStep
                      ? 'bg-primary/50'
                      : 'bg-muted'
                  }`}
                />
              ))}
            </div>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-6" style={{ WebkitOverflowScrolling: 'touch' }}>
          {currentStepData.content}
        </div>

        <div className="sticky bottom-0 z-10 bg-background border-t p-6 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {!isFirstStep && (
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  size="sm"
                >
                  Previous
                </Button>
              )}
              {!isLastStep && (
                <Button
                  variant="ghost"
                  onClick={handleSkip}
                  size="sm"
                  className="text-muted-foreground"
                >
                  Skip Guide
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {currentStep + 1} of {steps.length}
              </span>
              <Button onClick={handleNext}>
                {isLastStep ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Got It!
                  </>
                ) : (
                  <>
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
