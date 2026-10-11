import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "./ui/button";

const plans = [
  {
    id: "free",
    name: "Free",
    description: "get started",
    monthlyPrice: 0,
    yearlyPrice: 0,
    lifetimePrice: 0,
    features: [
      "Daily single pick",
      "Public results calendar",
      "Basic performance stats",
      "All sports coverage",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    description: "most popular",
    monthlyPrice: 5000,
    yearlyPrice: 48000, // 20% off (5000 × 12 × 0.8)
    lifetimePrice: 120000, // 2.5 years value
    features: [
      "Everything in Free",
      "Detailed prediction analysis",
      "2 personal trackers",
      "Advanced analytics",
      "New-pick alerts",
    ],
  },
  {
    id: "proplus",
    name: "Pro Plus",
    description: "unlimited power",
    monthlyPrice: 14000,
    yearlyPrice: 134400, // 20% off (14000 × 12 × 0.8)
    lifetimePrice: 336000, // 2.5 years value
    features: [
      "Everything in Pro",
      "Unlimited personal trackers",
      "Unlimited rollover trackers",
      "Unlimited Edidangle trackers",
      "Complete performance history",
    ],
  },
];

const TRANSITION = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
  mass: 0.8,
};

function formatNGN(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ModernPricing({ onStart }: { onStart: () => void }) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly" | "lifetime">("monthly");
  const [selectedPlan, setSelectedPlan] = useState("pro");

  return (
    <section id="pricing" className="section">
      <div className="pricing-heading">
        <div className="eyebrow">YOUR GAME. YOUR PLAN.</div>
        <h2>A sharper edge, at every level.</h2>
        <p>Start free. Unlock more when you're ready.</p>
      </div>

      <div className="w-full max-w-[450px] mx-auto flex flex-col gap-6 p-6 rounded-2xl border border-border bg-card shadow-sm mt-8">
        <div className="flex flex-col gap-4">
          <h3 className="text-xl font-semibold text-foreground tracking-tight">
            Select a Plan
          </h3>
          <div className="bg-secondary p-1 h-10 w-full rounded-xl ring-1 ring-border grid grid-cols-3">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`h-full rounded-lg text-[11px] font-medium relative transition-colors duration-300 ${
                billingCycle === "monthly"
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {billingCycle === "monthly" && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-background rounded-lg shadow-sm ring-1 ring-border"
                  transition={TRANSITION}
                />
              )}
              <span className="relative z-10">Monthly</span>
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={`h-full rounded-lg text-[11px] font-medium relative transition-colors duration-300 flex items-center justify-center gap-1 ${
                billingCycle === "yearly"
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {billingCycle === "yearly" && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-background rounded-lg shadow-sm ring-1 ring-border"
                  transition={TRANSITION}
                />
              )}
              <span className="relative z-10">Yearly</span>
              <span className="relative z-10 bg-primary text-[8px] font-bold px-1 py-0.5 rounded-full uppercase text-primary-foreground tracking-tight whitespace-nowrap">
                20%
              </span>
            </button>
            <button
              onClick={() => setBillingCycle("lifetime")}
              className={`h-full rounded-lg text-[11px] font-medium relative transition-colors duration-300 flex items-center justify-center gap-1 ${
                billingCycle === "lifetime"
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {billingCycle === "lifetime" && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-background rounded-lg shadow-sm ring-1 ring-border"
                  transition={TRANSITION}
                />
              )}
              <span className="relative z-10">Lifetime</span>
              <span className="relative z-10 bg-purple-600 text-[8px] font-bold px-1 py-0.5 rounded-full uppercase text-white tracking-tight whitespace-nowrap">
                BEST
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {plans.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const price = 
              billingCycle === "monthly" ? plan.monthlyPrice : 
              billingCycle === "yearly" ? plan.yearlyPrice : 
              plan.lifetimePrice;

            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className="relative cursor-pointer"
              >
                <div
                  className={`relative rounded-xl bg-background border transition-colors duration-300 ${
                    isSelected ? "z-10 border-primary border-2" : "border-border"
                  }`}
                >
                  <div className="p-5">
                    <div className="flex justify-between items-start">
                      <div className="flex gap-4">
                        <div className="mt-1 shrink-0">
                          <div
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                              isSelected
                                ? "border-primary"
                                : "border-muted-foreground/15"
                            }`}
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {isSelected && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  exit={{ scale: 0 }}
                                  className="w-4 h-4 rounded-full bg-primary"
                                  transition={{
                                    type: "spring",
                                    stiffness: 300,
                                    damping: 25,
                                    duration: 0.2,
                                  }}
                                />
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-lg font-medium text-foreground leading-tight">
                            {plan.name}
                          </h4>
                          <p className="text-sm text-muted-foreground lowercase">
                            {plan.description}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-semibold text-foreground whitespace-nowrap">
                          {formatNGN(price)}
                        </div>
                        <div className="text-xs text-muted-foreground/60 flex items-center justify-end gap-1">
                          {billingCycle === "monthly" ? "/month" : billingCycle === "yearly" ? "/year" : "one-time"}
                        </div>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isSelected && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.4,
                            ease: [0.32, 0.72, 0, 1],
                          }}
                          className="overflow-hidden w-full"
                        >
                          <div className="pt-6 flex flex-col gap-4">
                            <div className="flex flex-col gap-3">
                              {plan.features.map((feature, idx) => (
                                <motion.div
                                  initial={{ opacity: 0, y: 5 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    delay: idx * 0.05,
                                    duration: 0.3,
                                  }}
                                  key={idx}
                                  className="flex items-center gap-3 text-sm text-foreground/80"
                                >
                                  <Check className="w-4 h-4 text-primary shrink-0" />
                                  {feature}
                                </motion.div>
                              ))}
                            </div>
                            <Button 
                              variant="hero" 
                              className="w-full h-11 mt-2"
                              onClick={(e) => {
                                e.stopPropagation();
                                onStart();
                              }}
                            >
                              {plan.id === "free" ? "Get Started Free" : "Start 7-Day Free Trial"}
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="trial-note mt-6">
        7 days. Every premium feature. No credit card required.
      </p>
    </section>
  );
}
