import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect, type FormEvent } from 'react';
import { ArrowUpRight, ArrowRight, Check, ChevronDown, Target, Activity, ShieldCheck, Bell, ChartNoAxesCombined, Layers, LockKeyhole, Menu, X, CircleDot, Dribbble, Trophy, Plus, Sparkles, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Brand } from '@/components/brand';
import { Pricing } from '@/components/pricing';
import { ModernPricing } from '@/components/modern-pricing';
import stadium from '@/assets/stadium.jpg';
import { getPublicStats, getTodayPickPreview, getLast14Days } from '@/lib/landing.functions';

export const Route = createFileRoute('/')({
 head: () => ({ meta: [
  { title: 'PrematchPredicts — Your edge before the game' },
  { name: 'description', content: 'AI and calculation-driven predictions across sports. Explore transparent results, personal trackers, and Premium and Pro plans with a seven-day trial.' },
  { property: 'og:title', content: 'PrematchPredicts — Your edge before the game' },
  { property: 'og:description', content: 'Less guesswork. More game intelligence. Explore all-sports predictions and a smarter way to track your performance.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }),
 loader: async () => {
   const [stats, todayPick, last14Days] = await Promise.all([
     getPublicStats(),
     getTodayPickPreview(),
     getLast14Days(),
   ]);
   return { stats, todayPick, last14Days };
 },
 component: Index,
});

const faqs = [
 ['How are the predictions created?', 'PrematchPredicts uses a model built on AI and calculations to assess sporting events. Predictions are informed estimates, not guarantees of an outcome.'],
 ['What is included in the 7-day trial?', 'The trial includes all Premium and Pro features, including detailed analysis, advanced analytics, alerts, and unlimited trackers, for seven days.'],
 ['What is the difference between Premium and Pro?', 'Premium includes detailed analysis, advanced analytics, alerts, and up to two personal trackers. Pro includes the same features with unlimited trackers.'],
 ['How does lifetime access work?', 'The proposed lifetime option is a one-time payment for access to your chosen plan rather than a recurring monthly or yearly subscription. Final terms and availability will be confirmed before payments open.'],
 ['Are winning predictions guaranteed?', 'No. Every prediction can lose, and past performance does not ensure future results. Set a budget, never chase losses, and only stake what you can afford to lose.'],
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

function Index() {
 const { stats, todayPick, last14Days } = Route.useLoaderData();
 const [auth, setAuth] = useState<'signin'|'signup'|null>(null);
 const [submitted, setSubmitted] = useState(false);
 const [menu, setMenu] = useState(false);
 const [legal, setLegal] = useState<string|null>(null);
 const [openFaq, setOpenFaq] = useState<number | null>(null);
 const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
 
 const openAuth = (mode: 'signin'|'signup') => {setSubmitted(false);setAuth(mode);};
 const submit = (e: FormEvent) => { e.preventDefault(); setSubmitted(true); };
 const nav = <><a href="#features" onClick={() => setMenu(false)}>The platform</a><a href="#performance" onClick={() => setMenu(false)}>Performance</a><a href="#pricing" onClick={() => setMenu(false)}>Pricing</a><a href="#faq" onClick={() => setMenu(false)}>FAQs</a></>;
 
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
 
 // Countdown timer - set launch date in localStorage on first visit
 useEffect(() => {
   const STORAGE_KEY = 'prematch_launch_date';
   let launchDate = localStorage.getItem(STORAGE_KEY);
   
   if (!launchDate) {
     // Set launch date to 50 days from now
     const launch = new Date();
     launch.setDate(launch.getDate() + 50);
     launchDate = launch.toISOString();
     localStorage.setItem(STORAGE_KEY, launchDate);
   }
   
   const updateCountdown = () => {
     const now = new Date().getTime();
     const target = new Date(launchDate!).getTime();
     const distance = target - now;
     
     if (distance > 0) {
       setCountdown({
         days: Math.floor(distance / (1000 * 60 * 60 * 24)),
         hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
         minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
         seconds: Math.floor((distance % (1000 * 60)) / 1000)
       });
     } else {
       setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 });
     }
   };
   
   updateCountdown();
   const interval = setInterval(updateCountdown, 1000);
   
   return () => clearInterval(interval);
 }, []);
 
 return <>
  <header className="site-header"><Brand /><nav className="nav-links" aria-label="Main navigation">{nav}</nav><div className="header-actions"><Button variant="ghost" className="header-signin text-xs" onClick={() => openAuth('signin')}>Sign in</Button><Button variant="hero" className="text-xs" onClick={() => openAuth('signup')}>Get started<ArrowUpRight /></Button><Button variant="ghost" size="icon" className="mobile-menu" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</Button></div></header>
  {menu && <nav className="mobile-nav" aria-label="Mobile navigation">{nav}<a href="#signin" onClick={e => {e.preventDefault();setMenu(false);openAuth('signin');}}>Sign in</a></nav>}
  <main>
   <section className="hero"><img className="hero-photo" src={stadium} width={1920} height={1024} alt="An electric-green illuminated football on the pitch in a floodlit stadium" fetchPriority="high" /><div className="hero-content"><h1>Your edge.<br/>Before the game.<br/><em>PrematchPredicts.</em></h1><p className="hero-copy">Less guesswork. More game intelligence.<br/>AI-powered predictions, transparent results, and the tools to make every decision more informed.</p><div className="hero-actions"><Button variant="hero" size="lg" className="h-12 text-xs whitespace-nowrap" onClick={() => openAuth('signup')}>Start free<ArrowUpRight /></Button><Button variant="heroOutline" size="lg" className="h-12 text-xs whitespace-nowrap" asChild><a href="#features">Explore<ArrowRight/></a></Button></div><div className="hero-fine"><span><Check/>7-day full-access trial</span><span><Check/>All sports. One platform.</span></div></div><div className="hero-caption"><Activity size={13}/> POWERED BY DATA. BUILT FOR THE GAME.</div></section>
   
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
     {/* Today's Pick - Dynamic */}
     <article className="feature-card feature-wide featured">
       <div>
         <div className="feature-icon"><Target/></div>
         <h3>Insight before kick-off.</h3>
         <p>Daily picks across sports, driven by AI and calculations. Go deeper with premium analysis to understand the reasoning behind each selection.</p>
         <span className="feature-label">AI + DATA-DRIVEN PICKS <ArrowUpRight size={11}/></span>
       </div>
       <div className="pick-preview">
         {todayPick ? (
           <>
             <div className="preview-top">
               <span className="pill">TODAY'S PICK</span>
               <span className="blurred-text">{todayPick.sport_title.toUpperCase()}</span>
             </div>
             <h4 className="team-names-locked">
               <LockKeyhole className="lock-icon" />
               <span className="blurred-teams">{todayPick.home_team} vs {todayPick.away_team}</span>
             </h4>
             <p className="blurred-text">{formatPickTime(todayPick.commence_time)}</p>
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
         )}
       </div>
     </article>
     
     {/* Results Calendar - Dynamic */}
     <article className="feature-card featured">
       <div className="feature-icon"><ShieldCheck/></div>
       <h3>Every result. On record.</h3>
       <p>Wins, losses, and voids. A clear results calendar that shows the whole picture—not just the highlights.</p>
       <div className="mini-calendar" aria-label="Last 14 days results">
         {['M','T','W','T','F','S','S'].map((v,i) => <span key={'day'+i}>{v}</span>)}
         {last14Days.slice(0, 14).map((day, i) => {
           const dayNum = new Date(day.date).getDate();
           return (
             <span 
               key={i} 
               className={
                 day.status === 'won' ? 'win' : 
                 day.status === 'lost' ? 'loss' : 
                 day.status === 'void' || day.status === 'push' ? '' : 
                 ''
               }
             >
               <span className="day-number">{dayNum}</span>
               <span className="day-status">
                 {day.status === 'won' ? '✓' : 
                  day.status === 'lost' ? '×' : 
                  day.status === 'void' || day.status === 'push' ? '−' : 
                  ''}
               </span>
             </span>
           );
         })}
       </div>
     </article>
     
     <article className="feature-card"><div className="feature-icon"><Layers/></div><h3>Your bankroll. Your rules.</h3><p>Keep <span className="keyword-personal">personal</span>, <span className="keyword-rollover">rollover</span>, and <span className="keyword-edidangle">Edidangle</span> trackers in one place. Two with <span className="keyword-premium">Premium</span>. Unlimited with <span className="keyword-pro">Pro</span>.</p><div className="mt-5"><div className="tracker-line"><span>Personal trackers</span><strong>2 with Premium</strong></div><div className="tracker-line"><span>Pro tracker limit</span><strong>Unlimited</strong></div></div><span className="feature-label"><LockKeyhole/>PREMIUM + PRO</span></article>
     <article className="feature-card"><div className="feature-icon"><ChartNoAxesCombined/></div><h3>Look beyond the win rate.</h3><p>Follow your <span className="keyword-roi">ROI</span>, <span className="keyword-profit">profit</span>, and <span className="keyword-performance">performance</span> over time. See your progress from a more useful perspective.</p><svg className="chart-preview" viewBox="0 0 300 90" role="img" aria-label="Illustrative performance trend"><path className="chart-grid" d="M0 20H300 M0 45H300 M0 70H300" strokeDasharray="3 5"/><path className="chart-fill" d="M0 80L20 65L40 72L60 48L80 58L100 45L120 54L140 31L160 42L180 28L200 37L220 16L240 26L260 8L280 18L300 3V90H0Z"/><path className="chart-line" d="M0 80L20 65L40 72L60 48L80 58L100 45L120 54L140 31L160 42L180 28L200 37L220 16L240 26L260 8L280 18L300 3"/></svg><span className="feature-label"><LockKeyhole/>PREMIUM ANALYTICS</span></article>
     <article className="feature-card"><div className="feature-icon"><Bell/></div><h3>Stay ahead of the action.</h3><p>New picks, straight to your attention. Stay connected to the selections that matter to you.</p><div className="alert-preview"><Bell/><div><strong>A new pick is ready.</strong><span>Your next insight, before the game.</span></div><span className="ml-auto text-muted-foreground text-[8px]">now</span></div><span className="feature-label"><LockKeyhole/>PREMIUM ALERTS</span></article>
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
   
   <ModernPricing onStart={() => openAuth('signup')}/>
   <section id="faq" className="section faq-section"><div><div className="eyebrow">A LITTLE MORE CLARITY.</div><h2>Good questions.<br/>Straight answers.</h2></div><div className="faq-list">{faqs.map(([q,a], idx) => <details key={q} open={openFaq === idx} onClick={(e) => { e.preventDefault(); setOpenFaq(openFaq === idx ? null : idx); }}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div></section>
   <section className="final-cta"><div className="eyebrow justify-center"><Sparkles size={13}/> THE NEXT GAME STARTS WITH YOU.</div><h2 className="mt-5">Make your next move informed.</h2><p>A clearer view of the game. An edge worth exploring.</p><Button variant="hero" size="lg" className="h-12 text-xs" onClick={() => openAuth('signup')}>Get started with PrematchPredicts<ArrowUpRight/></Button></section>
  </main>
  <footer className="footer"><div className="footer-top"><Brand/><div className="footer-links"><a href="#features">Platform</a><a href="#pricing">Pricing</a><a href="#faq">FAQs</a></div></div><div className="footer-bottom"><span>© 2026 PrematchPredicts. All rights reserved.</span><div className="flex gap-5"><a href="#privacy" onClick={e => {e.preventDefault();setLegal('Privacy');}}>Privacy</a><a href="#terms" onClick={e => {e.preventDefault();setLegal('Terms');}}>Terms</a><span>18+ · Play responsibly</span></div></div><p className="footer-disclaimer">Predictions are informational, not guarantees. Past results do not guarantee future performance. Betting involves risk; only stake what you can afford to lose. PrematchPredicts is not a bookmaker and does not accept wagers.</p></footer>
  <Dialog open={auth !== null} onOpenChange={open => {if(!open)setAuth(null);}}><DialogContent className="max-w-[420px] w-[calc(100%-32px)]"><div className="auth-logo text-center"><Brand/></div><DialogDescription className="text-center">
    <div className="space-y-4">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10">
        <Clock className="w-8 h-8 text-primary" />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-1">In Development</h3>
        <p className="text-sm text-muted-foreground">Account services launching soon</p>
      </div>
      <div className="countdown-grid">
        <div className="countdown-item">
          <div className="countdown-number">{countdown.days}</div>
          <div className="countdown-label">Days</div>
        </div>
        <div className="countdown-item">
          <div className="countdown-number">{countdown.hours}</div>
          <div className="countdown-label">Hours</div>
        </div>
        <div className="countdown-item">
          <div className="countdown-number">{countdown.minutes}</div>
          <div className="countdown-label">Minutes</div>
        </div>
        <div className="countdown-item">
          <div className="countdown-number">{countdown.seconds}</div>
          <div className="countdown-label">Seconds</div>
        </div>
      </div>
    </div>
  </DialogDescription></DialogContent></Dialog>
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
