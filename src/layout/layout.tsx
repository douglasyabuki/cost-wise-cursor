import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ChartScatter, Sparkles } from "lucide-react";
import type { MouseEventHandler, ReactNode } from "react";

import { AppLink } from "@/components/app-link";
import { LogoMark } from "@/components/logo-mark";
import { TooltipProvider } from "@/components/ui/tooltip";

const queryClient = new QueryClient();

interface LayoutProps {
  isBenchmarks: boolean;
  onLinkClick: MouseEventHandler<HTMLDivElement>;
  children: ReactNode;
}

/**
 * Provides shared queries, tooltips, and the sticky branded navigation bar.
 * @param props - Active view, internal link handler, and page content.
 * @returns The responsive application shell with a semantic main landmark.
 */
export const Layout = ({
  isBenchmarks,
  onLinkClick,
  children,
}: LayoutProps) => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <div className="min-h-screen" onClick={onLinkClick}>
        <header className="bg-background/80 supports-backdrop-filter:bg-background/65 sticky top-0 z-40 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-x-4 px-3 py-2.5 sm:px-6">
            <AppLink
              className="gap-2.5 border-transparent bg-transparent px-0 hover:border-transparent hover:bg-transparent"
              href="/"
              id="brand-home"
            >
              <LogoMark
                alt=""
                className="size-8 rounded-lg"
                name="agent-model-guide"
              />
              <span className="flex flex-col items-start gap-1 leading-none">
                <span className="sr-only text-[0.95rem] font-semibold tracking-tight min-[400px]:not-sr-only">
                  Agent Model Guide
                </span>
                <span className="text-muted-foreground hidden font-mono text-[0.65rem] tracking-wider uppercase sm:inline">
                  for Grok Build
                </span>
              </span>
            </AppLink>
            <nav
              aria-label="Primary"
              className="bg-muted/40 flex items-center gap-0.5 rounded-full border p-1"
            >
              <AppLink
                aria-current={!isBenchmarks ? "page" : undefined}
                href="/"
                id="nav-picks"
                navigation
              >
                <Sparkles aria-hidden="true" />
                Picks
              </AppLink>
              <AppLink
                aria-current={isBenchmarks ? "page" : undefined}
                href="/benchmarks"
                id="nav-benchmarks"
                navigation
              >
                <ChartScatter aria-hidden="true" />
                Benchmarks
              </AppLink>
            </nav>
          </div>
          <div
            aria-hidden="true"
            className="via-primary/45 h-px bg-linear-to-r from-transparent to-transparent"
          />
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl px-3 py-6 outline-none sm:px-6 sm:py-10"
        >
          {children}
        </main>
      </div>
    </TooltipProvider>
  </QueryClientProvider>
);
