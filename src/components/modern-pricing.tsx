import { AnimatePresence, motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const currencies = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "NGN", symbol: "₦", name: "Nigerian Naira" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
];

// Default fallback rates (used if API fails)
const fallbackRates: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  NGN: 1630,
  INR: 83,
};

const plans = [
  {
    id: "pro",
    name: "Pro",
    description: "most popular",
    twoWeekPrice: 2.59,
    monthlyPrice: 4.54,
    features: [
      "Full dashboard access",
      "Detailed prediction analysis",
      "Unlimited personal trackers",
      "Advanced analytics & ROI tracking",
      "New-pick alerts",
      "ACC Slate access (3-5 games)",
      "Expert Pick (85%+ tracked)",
      "Historical data export",
      "Priority support",
    ],
  },
];

const TRANSITION = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
  mass: 0.8,
};

function formatPrice(amount: number, currencyCode: string, rates: Record<string, number>): string {
  if (amount === 0) {
    return "Free";
  }

  const currency = currencies.find(c => c.code === currencyCode);
  if (!currency) return amount.toString();

  // Convert from USD base to target currency
  const rate = rates[currencyCode] ?? 1; // Fallback to 1 if rate not found
  const converted = amount * rate;

  // For NGN, manually format to avoid "NGN" prefix issue
  if (currencyCode === "NGN") {
    return `₦${Math.round(converted).toLocaleString()}`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: currencyCode === "USD" || currencyCode === "EUR" || currencyCode === "GBP" ? 2 : 0,
    maximumFractionDigits: currencyCode === "USD" || currencyCode === "EUR" || currencyCode === "GBP" ? 2 : 0,
  }).format(converted);
}

// Fetch live exchange rates from exchangerate-api.com (free tier)
async function fetchExchangeRates(): Promise<Record<string, number>> {
  try {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    if (!response.ok) throw new Error('Failed to fetch rates');
    
    const data = await response.json();
    return {
      USD: 1,
      EUR: data.rates.EUR,
      GBP: data.rates.GBP,
      NGN: data.rates.NGN,
      INR: data.rates.INR,
    };
  } catch (error) {
    console.warn('[PRICING] Using fallback exchange rates:', error);
    return fallbackRates;
  }
}

export function ModernPricing({ onStart }: { onStart: () => void }) {
  const [billingCycle, setBillingCycle] = useState<"twoWeek" | "monthly">("monthly");
  const [exchangeRates, setExchangeRates] = useState(fallbackRates);
  const [currency, setCurrency] = useState("USD");

  // Fetch live exchange rates on mount
  useEffect(() => {
    fetchExchangeRates().then(rates => setExchangeRates(rates));
  }, []);

  return (
    <section id="pricing" className="section">
      <div className="pricing-heading">
        <div className="eyebrow">YOUR GAME. YOUR PLAN.</div>
        <h2>A sharper edge, at every level.</h2>
        <p>Choose your commitment. Unlock full access.</p>
      </div>

      <div className="w-full max-w-[450px] mx-auto flex flex-col gap-6 p-6 rounded-2xl border border-border bg-card shadow-sm mt-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-foreground tracking-tight">
              Select a Plan
            </h3>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-background hover:bg-secondary transition-colors text-sm font-medium">
                  <span>{currencies.find(c => c.code === currency)?.symbol}</span>
                  <span>{currency}</span>
                  <ChevronDown className="w-4 h-4 opacity-50" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[180px]">
                {currencies.map((curr) => (
                  <DropdownMenuItem
                    key={curr.code}
                    onClick={() => setCurrency(curr.code)}
                    className="flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{curr.symbol}</span>
                      <span className="text-sm font-medium">{curr.code}</span>
                    </div>
                    {currency === curr.code && (
                      <Check className="w-4 h-4 text-primary" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="bg-secondary p-1 h-10 w-full rounded-xl ring-1 ring-border grid grid-cols-2 animate-pulse-ring">
            <button
              onClick={() => setBillingCycle("twoWeek")}
              className={`h-full rounded-lg text-[11px] font-medium relative transition-colors duration-300 ${
                billingCycle === "twoWeek"
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {billingCycle === "twoWeek" && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-primary rounded-lg shadow-lg ring-1 ring-primary/30"
                  style={{ boxShadow: "0 2px 12px oklch(0.58 0.18 155 / 0.35)" }}
                  transition={TRANSITION}
                />
              )}
              <span className="relative z-10">2 Weeks</span>
            </button>
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`h-full rounded-lg text-[11px] font-medium relative transition-colors duration-300 flex items-center justify-center gap-1 ${
                billingCycle === "monthly"
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {billingCycle === "monthly" && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-primary rounded-lg shadow-lg ring-1 ring-primary/30"
                  style={{ boxShadow: "0 2px 12px oklch(0.58 0.18 155 / 0.35)" }}
                  transition={TRANSITION}
                />
              )}
              <span className="relative z-10">1 Month</span>
              <span className={`relative z-10 text-[8px] font-bold px-1 py-0.5 rounded-full uppercase tracking-tight whitespace-nowrap ${
                billingCycle === "monthly" 
                  ? "bg-primary-foreground text-primary" 
                  : "bg-primary text-primary-foreground"
              }`}>
                12%
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {plans.map((plan) => {
            const price = 
              billingCycle === "twoWeek" ? plan.twoWeekPrice : 
              plan.monthlyPrice;

            return (
              <div
                key={plan.id}
                className="relative"
              >
                <div
                  className="relative rounded-xl bg-background border-2 border-primary"
                >
                  <div className="p-5">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h4 className="text-lg font-medium text-foreground leading-tight">
                          {plan.name}
                        </h4>
                        <p className="text-sm text-muted-foreground lowercase">
                          {plan.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-semibold text-foreground whitespace-nowrap">
                          {formatPrice(price, currency, exchangeRates)}
                        </div>
                        <div className="text-xs text-muted-foreground/60 flex items-center justify-end gap-1">
                          {billingCycle === "twoWeek" ? "/2 weeks" : "/month"}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3">
                        {plan.features.map((feature, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-3 text-sm text-foreground/80"
                          >
                            <Check className="w-4 h-4 text-primary shrink-0" />
                            {feature}
                          </div>
                        ))}
                      </div>
                      <Button 
                        variant="hero" 
                        className="w-full h-11 mt-2"
                        onClick={onStart}
                      >
                        Get Started Now
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="trial-note mt-6">
        Choose your plan. Get instant access to all premium features.
      </p>
    </section>
  );
}
