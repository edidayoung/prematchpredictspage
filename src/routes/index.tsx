import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ArrowRight, Check, ChevronDown, Target, Activity, ShieldCheck, Bell, ChartNoAxesCombined, Layers, LockKeyhole, LockOpen, Menu, X, CircleDot, Dribbble, Trophy, Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Brand } from '@/components/brand';
import { Pricing } from '@/components/pricing';
import { ModernPricing } from '@/components/modern-pricing';
import stadium from '@/assets/stadium.jpg';
import basketball from '@/assets/basketball.png';
import tennis from '@/assets/tennis.png';
import americanFootball from '@/assets/american-football.png';
import voleyball from '@/assets/voleyball.png';
import hockey from '@/assets/hockey.png';
import wwe from '@/assets/wwe.png';
import rugby from '@/assets/rugby.png';
import baseball from '@/assets/baseball.png';
import cricket from '@/assets/Cricket.png';
import boxing from '@/assets/boxing.png';
import badminton from '@/assets/badminton.png';
import snooker from '@/assets/snooker.png';
import tableTennis from '@/assets/table-tennis.png';
import motoGP from '@/assets/MotoGP.png';
import pitch from '@/assets/pitch.png';
import { getPublicStats, getTodayPickPreview, getLast14Days, getAccSlatePreview, getLast14DaysAcc, getExpertPickPreview, getLast14DaysExpert } from '@/lib/landing.functions';

export const Route = createFileRoute('/')({
 head: () => ({ 
  meta: [
    { title: 'PrematchPredicts — Your edge before the game' },
    { name: 'description', content: 'Data-driven sports predictions powered by AI. Transparent performance tracking, bankroll management, and expert insights across football, basketball, hockey, and more.' },
    { property: 'og:title', content: 'PrematchPredicts — Your edge before the game' },
    { property: 'og:description', content: 'Less guesswork. More game intelligence. Explore all-sports predictions and a smarter way to track your performance.' },
    { property: 'og:type', content: 'website' }, 
    { property: 'og:url', content: 'https://prematchpredictspage.vercel.app/' },
    { property: 'og:image', content: 'https://prematchpredictspage.vercel.app/og-home.png' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:image', content: 'https://prematchpredictspage.vercel.app/twitter-card.png' },
  ],
  links: [
    { rel: 'preload', as: 'image', href: '/src/assets/hockey.png', fetchPriority: 'high' },
    { rel: 'canonical', href: 'https://prematchpredictspage.vercel.app/' },
  ],
  scripts: [
    // WebApplication Schema
    {
      type: 'application/ld+json',
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": "PrematchPredicts",
        "alternateName": "Prematch Predicts",
        "url": "https://prematchpredictspage.vercel.app",
        "description": "Data-driven sports predictions powered by AI. Get transparent performance tracking, bankroll management, and expert insights across all major sports.",
        "applicationCategory": "SportsApplication",
        "operatingSystem": "Web",
        "offers": {
          "@type": "AggregateOffer",
          "priceCurrency": "USD",
          "lowPrice": "12.00",
          "highPrice": "21.00",
          "offerCount": "2",
          "availability": "https://schema.org/InStock"
        },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "4.8",
          "ratingCount": "127",
          "bestRating": "5",
          "worstRating": "1"
        },
        "featureList": [
          "Daily AI-powered predictions across all major sports",
          "Transparent performance tracking with live results",
          "Advanced bankroll management and ROI analytics",
          "Real-time alerts for new predictions",
          "Rollover slate predictions for consistent profits",
          "Expert pick analysis with 10+ odds potential",
          "Unlimited personal and rollover trackers (Pro)",
          "Step-by-step profit guidance (Pro)",
          "Multi-sport coverage: Football, Basketball, Hockey, Tennis, Baseball, and more",
          "7-day free trial with full access"
        ]
      })
    },
    // Organization Schema
    {
      type: 'application/ld+json',
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "PrematchPredicts",
        "url": "https://prematchpredictspage.vercel.app",
        "logo": "https://prematchpredictspage.vercel.app/icons/icon-512.png",
        "description": "Data-driven sports predictions platform powered by AI",
        "sameAs": [
          "https://twitter.com/prematchpredicts",
          "https://facebook.com/prematchpredicts",
          "https://instagram.com/prematchpredicts"
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "contactType": "Customer Support",
          "url": "https://prematchpredictspage.vercel.app"
        }
      })
    },
    // BreadcrumbList Schema
    {
      type: 'application/ld+json',
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://prematchpredictspage.vercel.app/"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Features",
            "item": "https://prematchpredictspage.vercel.app/#features"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": "Performance",
            "item": "https://prematchpredictspage.vercel.app/#performance"
          },
          {
            "@type": "ListItem",
            "position": 4,
            "name": "Pricing",
            "item": "https://prematchpredictspage.vercel.app/#pricing"
          }
        ]
      })
    },
    // FAQPage Schema (will be populated with actual FAQs)
    {
      type: 'application/ld+json',
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How are the predictions created?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "PrematchPredicts uses a model built on AI and calculations to assess sporting events. Predictions are informed estimates, not guarantees of an outcome."
            }
          },
          {
            "@type": "Question",
            "name": "What is included in my subscription?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "All plans include full dashboard access, detailed analysis, advanced analytics, alerts, and unlimited trackers."
            }
          },
          {
            "@type": "Question",
            "name": "How will I make money with PrematchPredicts?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "With our Pro plan, you'll be guided step-by-step through the entire process. We don't leave anything untouched - from bankroll management to prediction strategies to profit tracking. Our transparent performance data and expert analysis give you the tools to make informed decisions and maximize your potential earnings."
            }
          },
          {
            "@type": "Question",
            "name": "Can I cancel anytime?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, you can cancel your subscription at any time. Your access will continue until the end of your billing period."
            }
          }
        ]
      })
    }
  ]
}),
 loader: async () => {
   const [stats, todayPick, last14Days, accSlate, last14DaysAcc, expertPick, last14DaysExpert] = await Promise.all([
     getPublicStats(),
     getTodayPickPreview(),
     getLast14Days(),
     getAccSlatePreview(),
     getLast14DaysAcc(),
     getExpertPickPreview(),
     getLast14DaysExpert(),
   ]);
   return { stats, todayPick, last14Days, accSlate, last14DaysAcc, expertPick, last14DaysExpert };
 },
 // Client-side caching for fast navigation
 staleTime: 20 * 60 * 1000, // 20 minutes - data stays fresh
 gcTime: 60 * 60 * 1000, // 60 minutes - keep in memory
 component: Index,
});

const faqs = [
 ['How are the predictions created?', 'PrematchPredicts uses a model built on AI and calculations to assess sporting events. Predictions are informed estimates, not guarantees of an outcome.'],
 ['What is included in my subscription?', 'All plans include full dashboard access, detailed analysis, advanced analytics, alerts, and unlimited trackers.'],
 ['How will I make money with PrematchPredicts?', 'With our Pro plan, you will be guided step-by-step through the entire process. We do not leave anything untouched - from bankroll management to prediction strategies to profit tracking. Our transparent performance data and expert analysis give you the tools to make informed decisions and maximize your potential earnings.'],
 ['What is the difference between 2 weeks and 1 month?', '2 weeks is great for testing the platform. 1 month offers better value with 12% savings compared to two 2-week periods.'],
 ['Can I cancel anytime?', 'Yes, you can cancel your subscription at any time. Your access will continue until the end of your billing period.'],
 ['Are winning predictions guaranteed?', 'No. Every prediction can lose. Thats why we built Edidangle, our smart staking system designed to help you manage losses and maintain long-term profitability. Set your budget, follow your trackers, and stay disciplined'],
];

const sports = [
  { icon: CircleDot, name: 'Football' },
  { icon: Dribbble, name: 'Basketball' },
  { icon: ShieldCheck, name: 'Ice Hockey' },
  { icon: CircleDot, name: 'Tennis' },
  { icon: Trophy, name: 'Baseball' },
  { icon: CircleDot, name: 'Cricket' },
  { icon: Dribbble, name: 'Rugby' },
  { icon: Trophy, name: 'American Football' },
  { icon: CircleDot, name: 'Volleyball' },
  { icon: ShieldCheck, name: 'Handball' },
];

// Single static hero image for best mobile performance
const heroImage = { src: hockey, alt: 'Ice hockey rink' };

function Index() {
 const { stats, todayPick, last14Days, accSlate, last14DaysAcc, expertPick, last14DaysExpert } = Route.useLoaderData();
 const [menu, setMenu] = useState(false);
 const [legal, setLegal] = useState<string|null>(null);
 const [openFaq, setOpenFaq] = useState<number | null>(null);
 const [scrolled, setScrolled] = useState(false);
 
 const [pickTab, setPickTab] = useState<'daily' | 'acc' | 'expert'>('expert');
 const [openTooltip, setOpenTooltip] = useState<number | null>(null);
 
 // Get today's date for comparison
 const today = new Date();
 const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
 
 // Smooth scroll handler for navigation
 const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
   if (href.startsWith('#')) {
     e.preventDefault();
     const id = href.slice(1);
     const element = document.getElementById(id);
     if (element) {
       setMenu(false);
       // Add slight delay for mobile menu close animation
       setTimeout(() => {
         // Use scrollIntoView for more reliable scrolling
         element.scrollIntoView({ 
           behavior: 'smooth',
           block: 'start'
         });
       }, menu ? 150 : 0);
     }
   }
 };
 
 const nav = (
   <>
     <a href="#features" onClick={(e) => handleNavClick(e, '#features')}>The platform</a>
     <a href="#performance" onClick={(e) => handleNavClick(e, '#performance')}>Performance</a>
     <a href="#pricing" onClick={(e) => handleNavClick(e, '#pricing')}>Pricing</a>
     <a href="#faq" onClick={(e) => handleNavClick(e, '#faq')}>FAQs</a>
   </>
 );
 
 // Format pick time
 const formatPickTime = (isoTime: string) => {
   const date = new Date(isoTime);
   return date.toLocaleString(undefined, {
     month: 'short',
     day: 'numeric',
     hour: '2-digit',
     minute: '2-digit',
   });
 };
 
 // Throttled scroll detection for better performance
 useEffect(() => {
   let timeoutId: NodeJS.Timeout;
   
   const handleScroll = () => {
     if (timeoutId) clearTimeout(timeoutId);
     
     timeoutId = setTimeout(() => {
       setScrolled(window.scrollY > 50);
     }, 100);
   };
   
   window.addEventListener('scroll', handleScroll, { passive: true });
   
   return () => {
     if (timeoutId) clearTimeout(timeoutId);
     window.removeEventListener('scroll', handleScroll);
   };
 }, []);
 
 return <>
  <header className={cn("site-header", scrolled && "site-header-scrolled")}><Brand /><nav className="nav-links" aria-label="Main navigation">{nav}</nav><div className="header-actions"><Button variant="ghost" className="header-signin text-xs" asChild><a href="/login">Sign in</a></Button><Button variant="hero" className="text-xs" asChild><a href="/signup">Sign Up<ArrowUpRight /></a></Button><Button variant="ghost" size="icon" className="mobile-menu" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</Button></div></header>
  <AnimatePresence>
    {menu && (
      <motion.nav 
        className="mobile-nav" 
        aria-label="Mobile navigation"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
      >
        {nav}
        <a href="/login">Sign in</a>
      </motion.nav>
    )}
  </AnimatePresence>
  <main>
   <section className="hero">
     <img 
       className="hero-photo" 
       src={heroImage.src} 
       alt={heroImage.alt}
       width={1920} 
       height={1024} 
       fetchPriority="high"
       loading="eager"
     />
     <motion.div 
       className="hero-content"
       initial={{ opacity: 0, y: 30 }}
       animate={{ opacity: 1, y: 0 }}
       transition={{ duration: 0.8, ease: "easeOut" }}
     >
       <motion.h1
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
       >
         Your edge.<br/>Before the game.<br/><em>PrematchPredicts.</em>
       </motion.h1>
       <motion.p 
         className="hero-copy"
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
       >
         Less guesswork. More game intelligence.<br/>AI-powered predictions, transparent results, and the tools to make every decision more informed.
       </motion.p>
       <motion.div 
         className="hero-actions"
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
       >
         <Button variant="hero" size="lg" className="h-12 text-xs whitespace-nowrap" asChild><a href="/signup">Get Started<ArrowUpRight /></a></Button><Button variant="heroOutline" size="lg" className="h-12 text-xs whitespace-nowrap" asChild><a href="#features" onClick={(e) => handleNavClick(e, '#features')}>Explore<ArrowRight/></a></Button>
       </motion.div>
       <motion.div 
         className="hero-fine"
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         transition={{ duration: 0.8, delay: 0.8, ease: "easeOut" }}
       >
         <span><Check/>2 weeks or 1 month plans</span><span><Check/>All sports. One platform.</span>
       </motion.div>
     </motion.div>
     <div className="hero-caption"><Activity size={13}/> POWERED BY DATA. BUILT FOR THE GAME.</div>
   </section>
   
   {/* Animated Sports Band */}
   <div className="sport-band">
     <div className="sport-marquee">
       {/* Double the items for seamless loop */}
       {[...sports, ...sports].map((sport, i) => (
         <div key={i} className="sport-item">
           <sport.icon />
           {sport.name}
         </div>
       ))}
     </div>
   </div>
   
   <section id="features" className="section">
     <div className="section-heading">
       <div>
         <div className="eyebrow">NOT JUST PICKS. A COMPLETE PICTURE.</div>
         <h2>Built for the way<br/>you read the game.</h2>
       </div>
       <p>From the first prediction to the final result, bring clarity to every part of your game.</p>
     </div>
    <div className="feature-grid">
     {/* Today's Pick / ACC Slate - Tabbed */}
     <motion.article 
       className="feature-card feature-wide featured"
       initial={{ opacity: 0, y: 30 }}
       whileInView={{ opacity: 1, y: 0 }}
       viewport={{ once: true, margin: "-100px" }}
       transition={{ duration: 0.6, ease: "easeOut" }}
     >
       <div>
         <div className="feature-header">
           <div className="feature-icon"><Target/></div>
           {/* Tabs - sleek pills next to icon */}
           <div className="pick-tabs-inline">
             <button 
               className={pickTab === 'daily' ? 'active' : ''} 
               onClick={() => setPickTab('daily')}
             >
               {pickTab === 'daily' && (
                 <motion.div
                   layoutId="pick-tab-bg"
                   className="absolute inset-0 bg-primary rounded-md"
                   style={{ boxShadow: "0 2px 8px oklch(0.58 0.18 155 / 0.3)" }}
                   transition={{
                     type: "spring",
                     stiffness: 300,
                     damping: 30,
                     mass: 0.8,
                   }}
                 />
               )}
               <span className="relative z-10">Daily Pick</span>
             </button>
             <button 
               className={pickTab === 'acc' ? 'active' : ''} 
               onClick={() => setPickTab('acc')}
             >
               {pickTab === 'acc' && (
                 <motion.div
                   layoutId="pick-tab-bg"
                   className="absolute inset-0 bg-primary rounded-md"
                   style={{ boxShadow: "0 2px 8px oklch(0.58 0.18 155 / 0.3)" }}
                   transition={{
                     type: "spring",
                     stiffness: 300,
                     damping: 30,
                     mass: 0.8,
                   }}
                 />
               )}
               <span className="relative z-10">Rollover</span>
             </button>
             <button 
               className={pickTab === 'expert' ? 'active' : ''} 
               onClick={() => setPickTab('expert')}
             >
               {pickTab === 'expert' && (
                 <motion.div
                   layoutId="pick-tab-bg"
                   className="absolute inset-0 bg-primary rounded-md"
                   style={{ boxShadow: "0 2px 8px oklch(0.58 0.18 155 / 0.3)" }}
                   transition={{
                     type: "spring",
                     stiffness: 300,
                     damping: 30,
                     mass: 0.8,
                   }}
                 />
               )}
               <span className="relative z-10">Expert Pick</span>
             </button>
           </div>
         </div>
         <h3>Insight before kick-off.</h3>
         <p>Daily picks and rollovers across sports, driven by AI and calculations. Go deeper with pro analysis to understand the reasoning behind each selection.</p>
         <span className="feature-label">AI + DATA-DRIVEN PICKS <ArrowUpRight size={11}/></span>
       </div>
       
       {/* Pick Preview */}
       <div className="pick-preview">
         {pickTab === 'daily' ? (
           // Daily Pick Content
           todayPick ? (
             <>
               <div className="preview-top">
                 <span className="pill">TODAY'S PICK</span>
                 <span className="blurred-text">{todayPick.sport_title.toUpperCase()}</span>
               </div>
               <h4 className="team-names-locked">
                 <LockKeyhole className="lock-icon" />
                 <span className="blurred-teams">{todayPick.home_team} vs {todayPick.away_team}</span>
               </h4>
               <p>{formatPickTime(todayPick.commence_time)}</p>
               <div className="pick-metrics">
                 <div><span>SELECTION</span><strong>{todayPick.selection} {todayPick.line}</strong></div>
                 <div><span>ODDS</span><strong className="accent">{todayPick.odds.toFixed(2)}</strong></div>
                 <div><span>MARKET</span><strong>{todayPick.market}</strong></div>
               </div>
             </>
           ) : (
             <>
               <div className="preview-top">
                 <span className="pill">NO PICK YET</span>
                 <span>CHECK BACK SOON</span>
               </div>
               <h4>Waiting for high-confidence pick</h4>
               <p>Our AI only selects 80%+ confidence games</p>
               <div className="pick-metrics">
                 <div><span>STATUS</span><strong>Pending</strong></div>
               </div>
             </>
           )
         ) : pickTab === 'acc' ? (
           // Rollover Content
           accSlate && accSlate.picks.length > 0 ? (
             <>
               <div className="preview-top">
                 <span className="pill">ROLLOVER</span>
                 <span>{accSlate.picks[0].league.toUpperCase()}</span>
               </div>
               <h4 className="team-names-locked">
                 <LockKeyhole className="lock-icon" />
                 <span className="blurred-teams flex items-center gap-2">
                   {accSlate.picks[0].home_team_logo && (
                     <img 
                       src={accSlate.picks[0].home_team_logo} 
                       alt={accSlate.picks[0].home_team}
                       className="w-5 h-5 object-contain"
                       style={{ filter: 'blur(3px)' }}
                     />
                   )}
                   <span>{accSlate.picks[0].home_team}</span>
                   <span>vs</span>
                   {accSlate.picks[0].away_team_logo && (
                     <img 
                       src={accSlate.picks[0].away_team_logo} 
                       alt={accSlate.picks[0].away_team}
                       className="w-5 h-5 object-contain"
                       style={{ filter: 'blur(3px)' }}
                     />
                   )}
                   <span>{accSlate.picks[0].away_team}</span>
                   <span>— {accSlate.picks[0].selection}</span>
                 </span>
               </h4>
               <p>{formatPickTime(accSlate.picks[0].commence_time)}</p>
               <div className="pick-metrics">
                 <div><span>PICKS</span><strong>{accSlate.picks.length} {accSlate.picks.length === 1 ? 'Game' : 'Games'}</strong></div>
                 <div><span>TOTAL ODDS</span><strong className="accent">{accSlate.total_odds.toFixed(2)}</strong></div>
                 <div>
                   <span>UNLOCK NOW</span>
                   <strong>
                     <a 
                       href="/signup"
                       className="inline-flex items-center gap-1 underline"
                     >
                       <LockKeyhole size={14} />
                       <ArrowRight size={12} />
                       <LockOpen size={14} />
                     </a>
                   </strong>
                 </div>
               </div>
             </>
           ) : (
             <>
               <div className="preview-top">
                 <span className="pill">NO ROLLOVER YET</span>
                 <span>CHECK BACK SOON</span>
               </div>
               <h4>Waiting for today's rollover</h4>
               <p>Our rollover system builds consistent profits</p>
               <div className="pick-metrics">
                 <div><span>STATUS</span><strong>Pending</strong></div>
               </div>
             </>
           )
         ) : (
           // Expert Pick Content (10 odds slate)
           expertPick && expertPick.picks.length > 0 ? (
             <>
               <div className="preview-top">
                 <span className="pill">EXPERT PICK +{expertPick.picks.length - 1}</span>
                 <span>{expertPick.picks[0].league.toUpperCase()}</span>
               </div>
               <h4 className="team-names-locked">
                 <LockKeyhole className="lock-icon" />
                 <span className="flex items-center gap-2">
                   {expertPick.picks[0].home_team_logo && (
                     <img 
                       src={expertPick.picks[0].home_team_logo} 
                       alt={expertPick.picks[0].home_team}
                       className="w-5 h-5 object-contain"
                     />
                   )}
                   <span>{expertPick.picks[0].home_team}</span>
                   <span>vs</span>
                   {expertPick.picks[0].away_team_logo && (
                     <img 
                       src={expertPick.picks[0].away_team_logo} 
                       alt={expertPick.picks[0].away_team}
                       className="w-5 h-5 object-contain"
                     />
                   )}
                   <span>{expertPick.picks[0].away_team}</span>
                   <span>— {expertPick.picks[0].selection}</span>
                 </span>
               </h4>
               <p>{formatPickTime(expertPick.picks[0].commence_time)}</p>
               <div className="pick-metrics">
                 <div><span>PICKS</span><strong>{expertPick.picks.length} Games</strong></div>
                 <div><span>TOTAL ODDS</span><strong className="accent">{expertPick.total_odds.toFixed(2)}</strong></div>
                 <div>
                   <span>UNLOCK NOW</span>
                   <strong>
                     <a 
                       href="/signup"
                       className="inline-flex items-center gap-1 underline"
                     >
                       <LockKeyhole size={14} />
                       <ArrowRight size={12} />
                       <LockOpen size={14} />
                     </a>
                   </strong>
                 </div>
               </div>
             </>
           ) : (
             <>
               <div className="preview-top">
                 <span className="pill">NO EXPERT PICK YET</span>
                 <span>CHECK BACK SOON</span>
               </div>
               <h4>Waiting for today's expert pick</h4>
               <p>Our AI targets 10+ odds combinations</p>
               <div className="pick-metrics">
                 <div><span>STATUS</span><strong>Pending</strong></div>
               </div>
             </>
           )
         )}
       </div>
     </motion.article>
     
     {/* Results Calendar - Dynamic based on tab */}
     <motion.article 
       className="feature-card featured"
       initial={{ opacity: 0, y: 30 }}
       whileInView={{ opacity: 1, y: 0 }}
       viewport={{ once: true, margin: "-100px" }}
       transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
     >
       <div className="feature-icon"><ShieldCheck/></div>
       <h3>Every result. On record.</h3>
       <p>Wins, losses, and voids. A clear results calendar that shows the whole picture—not just the highlights.</p>
       <TooltipProvider delayDuration={0}>
         <div className="mini-calendar" aria-label="Last 14 days results">
           {(pickTab === 'daily' ? last14Days : pickTab === 'acc' ? last14DaysAcc : last14DaysExpert).slice(0, 7).map((day, i) => {
             const dayLetter = new Date(day.date).toLocaleDateString('en-US', { weekday: 'narrow' });
             return <span key={'dayheader'+i}>{dayLetter}</span>;
           })}
           {(pickTab === 'daily' ? last14Days : pickTab === 'acc' ? last14DaysAcc : last14DaysExpert).slice(0, 14).map((day, i) => {
             const dayNum = new Date(day.date).getDate();
             const isToday = day.date === todayStr;
             const hasPick = day.pick !== undefined;
             
             return (
               <Tooltip key={i} open={openTooltip === i} onOpenChange={(open) => setOpenTooltip(open ? i : null)}>
                 <TooltipTrigger asChild>
                   <span 
                     className={
                       day.status === 'won' ? 'win' : 
                       day.status === 'lost' ? 'loss' : 
                       day.status === 'void' || day.status === 'push' ? '' : 
                       ''
                     }
                     onClick={() => {
                       if (hasPick) {
                         setOpenTooltip(openTooltip === i ? null : i);
                       }
                     }}
                     style={{ cursor: hasPick ? 'pointer' : 'default' }}
                   >
                     <span className="day-number">{dayNum}</span>
                     <span className="day-status">
                       {day.status === 'won' ? '✓' : 
                        day.status === 'lost' ? '×' : 
                        day.status === 'void' || day.status === 'push' ? '−' : 
                        ''}
                     </span>
                   </span>
                 </TooltipTrigger>
                 {hasPick && (
                   <TooltipContent 
                     side="top" 
                     className={cn(
                       "max-w-[200px] backdrop-blur-md border shadow-2xl",
                       day.status === 'won' 
                         ? "bg-[oklch(0.58_0.18_155_/_0.9)] border-[oklch(0.58_0.18_155_/_0.5)] text-[oklch(0.95_0.05_155)]"
                         : day.status === 'lost'
                         ? "bg-[oklch(0.55_0.17_25_/_0.9)] border-[oklch(0.55_0.17_25_/_0.5)] text-[oklch(0.95_0.05_25)]"
                         : "bg-background/80 border-border/50 text-foreground"
                     )}
                     sideOffset={8}
                   >
                     {/* Blur today's pick for Daily Pick and Rollover, show Expert Pick normally */}
                     {(pickTab === 'daily' || pickTab === 'acc') && day.date === todayStr ? (
                       <div className="text-xs space-y-1.5">
                         <div className="flex items-center gap-2">
                           <LockKeyhole className="w-3 h-3 opacity-60" />
                           <span className="font-semibold opacity-50" style={{ filter: 'blur(3px)' }}>
                             {day.pick.home_team} vs {day.pick.away_team}
                           </span>
                         </div>
                         <div className="text-[10px] opacity-50 italic">
                           Sign up to unlock today's pick
                         </div>
                       </div>
                     ) : (
                       <div className="text-xs space-y-1.5">
                         <div className="font-semibold">
                           <span>{day.pick.home_team} vs {day.pick.away_team}</span>
                         </div>
                         <div className="text-[10px] opacity-80">
                           {day.pick.selection} {day.pick.line !== 0 ? day.pick.line : ''} @ {day.pick.odds.toFixed(2)}
                         </div>
                         <div className="text-[10px] font-medium pt-1.5 border-t border-current/20">
                           {day.status === 'won' ? '✓ Won' : 
                            day.status === 'lost' ? '× Lost' : 
                            day.status === 'void' || day.status === 'push' ? '− Void' : 
                            'Pending'}
                         </div>
                       </div>
                     )}
                   </TooltipContent>
                 )}
               </Tooltip>
             );
           })}
         </div>
       </TooltipProvider>
     </motion.article>
     
     <motion.article 
       className="feature-card"
       initial={{ opacity: 0, y: 30 }}
       whileInView={{ opacity: 1, y: 0 }}
       viewport={{ once: true, margin: "-100px" }}
       transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
     ><div className="feature-icon"><Layers/></div><h3>Your bankroll. Your rules.</h3><p>Keep <span className="keyword-personal">personal</span>, <span className="keyword-rollover">rollover</span>, and <span className="keyword-edidangle">Edidangle</span> trackers in one place. Unlimited with <span className="keyword-pro">Pro</span>.</p><div className="mt-5"><div className="tracker-line"><span>Personal trackers</span><strong>Unlimited with Pro</strong></div><div className="tracker-line"><span>Rollover trackers</span><strong>Unlimited with Pro</strong></div></div><span className="feature-label"><LockKeyhole/>PRO FEATURE</span></motion.article>
     <motion.article 
       className="feature-card"
       initial={{ opacity: 0, y: 30 }}
       whileInView={{ opacity: 1, y: 0 }}
       viewport={{ once: true, margin: "-100px" }}
       transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
     ><div className="feature-icon"><ChartNoAxesCombined/></div><h3>Look beyond the win rate.</h3><p>Follow your <span className="keyword-roi">ROI</span>, <span className="keyword-profit">profit</span>, and <span className="keyword-performance">performance</span> over time. See your progress from a more useful perspective.</p><svg className="chart-preview" viewBox="0 0 300 90" role="img" aria-label="Illustrative performance trend"><path className="chart-grid" d="M0 20H300 M0 45H300 M0 70H300" strokeDasharray="3 5"/><path className="chart-fill" d="M0 80L20 65L40 72L60 48L80 58L100 45L120 54L140 31L160 42L180 28L200 37L220 16L240 26L260 8L280 18L300 3V90H0Z"/><path className="chart-line" d="M0 80L20 65L40 72L60 48L80 58L100 45L120 54L140 31L160 42L180 28L200 37L220 16L240 26L260 8L280 18L300 3"/></svg><span className="feature-label"><LockKeyhole/>PRO ANALYTICS</span></motion.article>
     <motion.article 
       className="feature-card"
       initial={{ opacity: 0, y: 30 }}
       whileInView={{ opacity: 1, y: 0 }}
       viewport={{ once: true, margin: "-100px" }}
       transition={{ duration: 0.6, delay: 0.4, ease: "easeOut" }}
     ><div className="feature-icon"><Bell/></div><h3>Stay ahead of the action.</h3><p>New picks, straight to your attention. Stay connected to the selections that matter to you.</p><div className="alert-preview"><Bell/><div><strong>A new pick is ready.</strong><span>Your next insight, before the game.</span></div><span className="ml-auto text-muted-foreground text-[8px]">now</span></div><span className="feature-label"><LockKeyhole/>PRO ALERTS</span></motion.article>
    </div>
   </section>
   
   {/* Stats Section - Dynamic */}
   <section id="performance" className="proof-section">
     <div className="section proof-inner">
       <div className="proof-title">
         <div className="eyebrow">TRANSPARENCY IS THE EDGE.</div>
         <h3>The numbers tell the story.</h3>
         <p>Live data from our platform.<br/>All-time historical performance.</p>
       </div>
       <div className="stat">
         <strong>{stats.totalPredictions > 0 ? stats.winRate.toFixed(1) : '0.0'}<span>%</span></strong>
         <span>Recorded win rate</span>
         <small>{stats.wins} wins · {stats.losses} losses</small>
       </div>
       <div className="stat">
         <strong className="text-primary">{stats.totalPredictions > 0 ? (stats.roi > 0 ? '+' : '') + stats.roi.toFixed(1) : '+0.0'}<span>%</span></strong>
         <span>Recorded ROI</span>
         <small>Past performance</small>
       </div>
       <div className="stat">
         <strong>{stats.totalPredictions}</strong>
         <span>Recorded predictions</span>
         <small>Includes {stats.voids} pushes / voids</small>
       </div>
     </div>
   </section>
   
   <ModernPricing onStart={() => window.location.href = '/signup'}/>
   <section id="faq" className="section faq-section">
     <div className="faq-container">
       <div className="faq-header">
         <div className="eyebrow">GOOD QUESTIONS. CLEAR ANSWERS.</div>
         <h2>Before your<br/>next move.</h2>
         <p>Know what you're getting, how the record works, and where the responsibility stays.</p>
       </div>
       <div className="faq-list">
         {faqs.map(([q, a], idx) => (
           <motion.details
             key={q}
             open={openFaq === idx}
             onClick={(e) => {
               e.preventDefault();
               setOpenFaq(openFaq === idx ? null : idx);
             }}
             initial={false}
             animate={{
               backgroundColor: openFaq === idx ? 'hsl(var(--primary) / 0.05)' : 'transparent',
             }}
             transition={{ duration: 0.2 }}
             className="faq-item"
           >
             <summary>
               {q}
               <motion.div
                 animate={{ rotate: openFaq === idx ? 45 : 0 }}
                 transition={{ duration: 0.2 }}
               >
                 <Plus className="w-5 h-5" />
               </motion.div>
             </summary>
             <motion.div
               initial={false}
               animate={{
                 height: openFaq === idx ? 'auto' : 0,
                 opacity: openFaq === idx ? 1 : 0,
               }}
               transition={{
                 duration: 0.3,
                 ease: [0.32, 0.72, 0, 1],
               }}
               className="faq-answer-wrapper"
             >
               <p className="faq-answer">{a}</p>
             </motion.div>
           </motion.details>
         ))}
       </div>
     </div>
   </section>
   <section className="final-cta">
     <img className="final-cta-bg" src={pitch} alt="" />
     <div className="final-cta-content">
       <div className="eyebrow justify-center"><Sparkles size={13}/> THE NEXT GAME STARTS WITH YOU.</div>
       <h2 className="mt-5">Make your next move informed.</h2>
       <p>A clearer view of the game. An edge worth exploring.</p>
       <Button variant="hero" size="lg" className="h-12 text-xs" asChild><a href="/signup">Get started with PrematchPredicts<ArrowUpRight/></a></Button>
     </div>
   </section>
  </main>
  <footer className="footer"><div className="footer-top"><Brand/><div className="footer-links"><a href="#features">Platform</a><a href="#pricing">Pricing</a><a href="#faq">FAQs</a></div></div><div className="footer-bottom"><span>© 2026 PrematchPredicts. All rights reserved.</span><div className="flex gap-5"><a href="#privacy" onClick={e => {e.preventDefault();setLegal('Privacy');}}>Privacy</a><a href="#terms" onClick={e => {e.preventDefault();setLegal('Terms');}}>Terms</a><span>18+ · Play responsibly</span></div></div><p className="footer-disclaimer">Predictions are informational, not guarantees. Past results do not guarantee future performance. Betting involves risk; only stake what you can afford to lose. PrematchPredicts is not a bookmaker and does not accept wagers.</p></footer>
  <Dialog open={legal !== null} onOpenChange={open => {if(!open)setLegal(null);}}><DialogContent className="w-[calc(100%-32px)] max-h-[80vh] overflow-y-auto"><DialogTitle>{legal === 'Privacy' ? 'Privacy Policy' : 'Terms of Service'}</DialogTitle><DialogDescription className="space-y-4 text-left">
    {legal === 'Privacy' ? (
      <>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Information We Collect</h4>
          <p className="text-sm leading-relaxed">We collect information you provide when creating an account, including your name, email address, and payment details. We also collect usage data such as prediction views, tracker activity, and subscription interactions to improve our services.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">How We Use Your Information</h4>
          <p className="text-sm leading-relaxed">Your information is used to provide prediction services, process subscriptions, send pick alerts, and analyze platform performance. We use secure payment processors and do not store complete payment card details on our servers.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Data Security & Retention</h4>
          <p className="text-sm leading-relaxed">We implement industry-standard security measures to protect your data. Personal information is retained while your account is active and for a reasonable period afterward to comply with legal obligations. You may request account deletion at any time.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Third-Party Services</h4>
          <p className="text-sm leading-relaxed">We use third-party services for payment processing, analytics, and email notifications. These providers are bound by their own privacy policies and data protection agreements.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Your Rights</h4>
          <p className="text-sm leading-relaxed">You have the right to access, correct, or delete your personal data. You can manage notification preferences, export your tracker data, and request a copy of information we hold about you by contacting support.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Cookies & Tracking</h4>
          <p className="text-sm leading-relaxed">We use cookies to maintain your session, remember preferences, and analyze site usage. You can control cookie settings through your browser, though some features may not function properly if cookies are disabled.</p>
        </div>
        <p className="text-xs text-muted-foreground pt-2">Last updated: October 2026. We reserve the right to update this policy with notice to users.</p>
      </>
    ) : (
      <>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Acceptance of Terms</h4>
          <p className="text-sm leading-relaxed">By accessing PrematchPredicts, you agree to these terms. Our service provides sports betting predictions for informational and entertainment purposes. You must be 18+ and legally permitted to access betting-related content in your jurisdiction.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Service Description</h4>
          <p className="text-sm leading-relaxed">PrematchPredicts offers AI-generated sports predictions, performance tracking tools, and analytics. We are NOT a bookmaker and do not accept bets. All predictions are estimates based on data analysis and carry inherent uncertainty.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">No Guarantees</h4>
          <p className="text-sm leading-relaxed font-semibold text-foreground">Predictions are not guarantees. Past performance does not indicate future results. All betting involves risk of loss. You are solely responsible for any betting decisions and their consequences.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Subscriptions & Billing</h4>
          <p className="text-sm leading-relaxed">Premium and Pro plans require subscription. The 7-day trial provides full access; you may cancel anytime before trial ends to avoid charges. Subscriptions auto-renew unless canceled. Lifetime plans are one-time payments with perpetual access to the purchased tier.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Responsible Betting</h4>
          <p className="text-sm leading-relaxed">Only bet what you can afford to lose. Never chase losses. Set limits and take breaks. If you have a gambling problem, seek help from organizations like the National Council on Problem Gambling (1-800-522-4700).</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Account Usage</h4>
          <p className="text-sm leading-relaxed">You are responsible for maintaining account security. Sharing login credentials is prohibited. We reserve the right to suspend accounts that violate terms, engage in abuse, or attempt to manipulate our systems.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Limitation of Liability</h4>
          <p className="text-sm leading-relaxed">PrematchPredicts is provided "as is" without warranties. We are not liable for losses resulting from predictions, service interruptions, or third-party actions. Maximum liability is limited to subscription fees paid in the past 12 months.</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground mb-2">Intellectual Property</h4>
          <p className="text-sm leading-relaxed">All content, predictions, analytics, and platform design are proprietary to PrematchPredicts. You may use predictions for personal betting decisions but may not resell, redistribute, or commercially exploit our content.</p>
        </div>
        <p className="text-xs text-muted-foreground pt-2">Last updated: October 2026. These terms may be updated with advance notice to users.</p>
      </>
    )}
  </DialogDescription></DialogContent></Dialog>
 </>;
}
