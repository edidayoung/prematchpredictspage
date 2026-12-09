import { Card, CardContent } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface StatVariant {
  label: string;
  value: string;
  subtitle?: string;
  color: string;
}

interface ShufflingStatCardProps {
  icon: LucideIcon;
  iconBgColor: string;
  iconColor: string;
  platformStat: StatVariant;
  userStat: StatVariant;
  intervalMs?: number;
  borderColor?: string;
  glowColor?: string;
}

export function ShufflingStatCard({
  icon: Icon,
  iconBgColor,
  iconColor,
  platformStat,
  userStat,
  intervalMs = 3500,
  borderColor = "border-primary/40",
  glowColor = "bg-primary/30",
}: ShufflingStatCardProps) {
  const [showPlatform, setShowPlatform] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowPlatform((prev) => !prev);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [intervalMs]);

  const currentStat = showPlatform ? platformStat : userStat;
  const handleClick = () => {
    setShowPlatform((prev) => !prev);
  };

  return (
    <div className="relative group" style={{ transform: 'skewX(-2deg)' }}>
      <div className={`absolute inset-0 rounded-lg ${glowColor} blur-sm`} />
      <Card 
        className={`relative bg-card/50 backdrop-blur border-2 ${borderColor} shadow-lg overflow-hidden cursor-pointer hover:bg-card/70 transition-colors active:scale-[0.98]`}
        onClick={handleClick}
      >
        <CardContent className="p-4 sm:p-6" style={{ transform: 'skewX(2deg)' }}>
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Show icon on mobile at bottom-right, desktop on left */}
            <div className={`hidden sm:block p-3 ${iconBgColor} rounded-lg flex-shrink-0`}>
              <Icon className={`w-6 h-6 ${iconColor}`} />
            </div>
            <div className="flex-1 min-w-0 relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={showPlatform ? "platform" : "user"}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1 truncate">
                    {currentStat.label}
                  </p>
                  <p className={`text-xl sm:text-2xl font-bold ${currentStat.color}`}>
                    {currentStat.value}
                  </p>
                  {currentStat.subtitle && (
                    <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                      {currentStat.subtitle}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
              {/* Small icon on mobile - bottom right corner */}
              <div className={`sm:hidden absolute -bottom-1 -right-1 p-1.5 ${iconBgColor} rounded-md`}>
                <Icon className={`w-4 h-4 ${iconColor}`} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
