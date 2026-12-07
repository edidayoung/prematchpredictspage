import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { PageLoader } from "@/components/ui/page-loader";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      // Basic Meta
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { title: "PrematchPredicts — Your Edge Before The Game" },
      
      // SEO Meta Tags
      { name: "description", content: "Data-driven sports predictions powered by AI. Get transparent performance tracking, bankroll management, and expert insights across football, basketball, hockey, and more." },
      { name: "keywords", content: "prematchpredicts, sports predictions, AI sports predictions, football predictions, basketball predictions, hockey predictions, daily sports predictions, sports betting predictions, betting tips, rollover betting strategy, sports analytics, bankroll management, ROI tracking, sports prediction tracker" },
      { name: "author", content: "PrematchPredicts" },
      { name: "robots", content: "index, follow" },
      
      // Open Graph Meta Tags
      { property: "og:title", content: "PrematchPredicts — Your Edge Before The Game" },
      { property: "og:site_name", content: "PrematchPredicts" },
      { property: "og:description", content: "Data-driven sports predictions powered by AI. Transparent performance tracking, bankroll management, and expert insights across all major sports." },
      { property: "og:image", content: "https://prematchpredicts.com/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://prematchpredicts.com" },
      { property: "og:locale", content: "en_US" },
      
      // Twitter Card Meta Tags
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "PrematchPredicts — Data-Driven Sports Predictions" },
      { name: "twitter:description", content: "AI-powered sports predictions with transparent performance tracking. Daily picks, rollover slates, and expert analysis." },
      { name: "twitter:image", content: "https://prematchpredicts.com/twitter-card.png" },
      
      // PWA Meta Tags
      { name: "theme-color", content: "#10b981" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "PrematchPredicts" },
    ],
    links: [
      // Stylesheets
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Sora:wght@400;500;600;700&display=swap" },
      
      // Favicon
      { rel: "icon", type: "image/svg+xml", href: "/prematch.svg" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icons/icon-192.png" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/icons/icon-512.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/icons/icon-192.png" },
      
      // PWA Manifest
      { rel: "manifest", href: "/manifest.json" },
      
      // Canonical URL
      { rel: "canonical", href: "https://prematchpredicts.com" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {/* Google Analytics */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-XXXXXXXXXX');
            `,
          }}
        />
        <script src="https://js.paystack.co/v1/inline.js" async></script>
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// Scroll to top on route change
function ScrollToTop() {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    // Don't scroll if navigating to a hash link
    if (window.location.hash) {
      return;
    }
    
    if (pathname.startsWith('/dashboard')) {
      return;
    }

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }, [pathname]);

  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [isReady, setIsReady] = useState(false);
  const [showContent, setShowContent] = useState(false);

  // Professional loading: ensure DOM is ready and minimum display time
  useEffect(() => {
    // Wait for DOM content to be fully loaded
    const handleReady = () => {
      // Minimum loading time for smooth UX (prevents flash)
      setTimeout(() => {
        setIsReady(true);
        // Add small delay before showing content for smooth fade-in
        setTimeout(() => setShowContent(true), 50);
      }, 1000); // 1 second minimum for professional feel
    };

    if (document.readyState === 'complete') {
      handleReady();
    } else {
      window.addEventListener('load', handleReady);
      return () => window.removeEventListener('load', handleReady);
    }
  }, []);

  // Keep showing loader until content is ready
  if (!isReady) {
    return <PageLoader />;
  }

  return (
    <div 
      className={`transition-opacity duration-300 ${
        showContent ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <QueryClientProvider client={queryClient}>
        <ScrollToTop />
        <Outlet />
        <Toaster />
      </QueryClientProvider>
    </div>
  );
}
