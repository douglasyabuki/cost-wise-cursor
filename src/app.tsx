import {
  lazy,
  type MouseEvent,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";

import { LoadingStatus } from "@/components/benchmarks/benchmark-query-status";
import { Layout } from "@/layout/layout";
import { PicksPage } from "@/pages/picks";
import {
  type BenchmarkSelection,
  getBenchmarkUrl,
  readBenchmarkRoute,
} from "@/utils/benchmark-route";

const BenchmarksPage = lazy(() =>
  import("@/pages/benchmarks").then((module) => ({
    default: module.BenchmarksPage,
  })),
);
const getLocation = () => window.location.pathname + window.location.search;
const isBenchmarkLocation = (href: string) =>
  /^\/benchmarks(?:\/|\?|$)/.test(href);

interface ReturnPosition {
  scrollY: number;
  focusId: string;
}

interface Navigation {
  href: string;
  revision: number;
  returnPosition?: ReturnPosition;
  focusMain?: boolean;
}

/**
 * Renders Picks and shareable benchmark dashboards with a common query cache and header.
 * @returns The application with native link destinations and history navigation.
 */
export const App = () => {
  const [navigation, setNavigation] = useState<Navigation>(() => ({
    href: getLocation(),
    revision: 0,
  }));
  const [visitedPicks, setVisitedPicks] = useState(
    () => !isBenchmarkLocation(getLocation()),
  );
  const isBenchmarks = isBenchmarkLocation(navigation.href);
  const { selection, invalid } = readBenchmarkRoute(navigation.href);

  const navigate = useCallback(
    (href: string, replace = false, focusMain = false) => {
      if (href === getLocation()) return;
      if (replace) window.history.replaceState(window.history.state, "", href);
      else window.history.pushState(null, "", href);
      if (!isBenchmarkLocation(href)) setVisitedPicks(true);
      setNavigation((current) => ({
        href,
        revision: current.revision,
        focusMain,
      }));
    },
    [],
  );

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const href = getLocation();
      if (!isBenchmarkLocation(href)) setVisitedPicks(true);
      setNavigation((current) => ({
        href,
        revision: current.revision + 1,
        returnPosition: event.state?.returnPosition,
        focusMain:
          isBenchmarkLocation(href) !== isBenchmarkLocation(current.href),
      }));
    };
    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  useLayoutEffect(() => {
    const { returnPosition, focusMain } = navigation;
    if (!returnPosition && !focusMain) return;
    const main = document.getElementById("main-content");
    if (!returnPosition) {
      window.scrollTo(0, 0);
      main?.focus({ preventScroll: true });
      return;
    }

    const restore = () => {
      const link = document.getElementById(returnPosition.focusId);
      if (!link || link.hasAttribute("data-restore-pending")) return false;
      window.scrollTo(0, returnPosition.scrollY);
      link.focus({ preventScroll: true });
      const bounds = link.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
        link.scrollIntoView({ block: "nearest" });
      }
      return true;
    };
    if (restore() || !main) return;
    window.scrollTo(0, returnPosition.scrollY);
    main.focus({ preventScroll: true });
    const observer = new MutationObserver(() => {
      if (restore()) observer.disconnect();
    });
    observer.observe(main, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-restore-pending"],
    });
    return () => observer.disconnect();
  }, [navigation]);

  const normalizedHref =
    isBenchmarks && invalid ? getBenchmarkUrl(selection) : undefined;
  useEffect(() => {
    if (normalizedHref && getLocation() === navigation.href) {
      window.history.replaceState(window.history.state, "", normalizedHref);
    }
  }, [navigation.href, normalizedHref]);

  const changeBenchmark = (
    change: Partial<BenchmarkSelection>,
    replace = false,
  ) => {
    const next = { ...selection, ...change };
    if (
      Object.keys(change).some(
        (key) =>
          next[key as keyof BenchmarkSelection] !==
          selection[key as keyof BenchmarkSelection],
      ) ||
      replace
    ) {
      navigate(getBenchmarkUrl(next), replace);
    }
  };

  const followLink = (event: MouseEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (!(event.target instanceof Element)) return;
    const anchor = event.target.closest<HTMLAnchorElement>("a[data-app-link]");
    if (
      !anchor ||
      anchor.origin !== location.origin ||
      (anchor.target && anchor.target !== "_self")
    )
      return;
    event.preventDefault();
    const href = anchor.pathname + anchor.search;
    if (href === getLocation()) return;

    if (anchor.id) {
      window.history.replaceState(
        {
          ...window.history.state,
          returnPosition: { scrollY: window.scrollY, focusId: anchor.id },
        },
        "",
      );
    }
    navigate(href, false, true);
  };

  return (
    <Layout isBenchmarks={isBenchmarks} onLinkClick={followLink}>
      {visitedPicks && (
        <div hidden={isBenchmarks}>
          <PicksPage />
        </div>
      )}
      {isBenchmarks && (
        <Suspense
          fallback={<LoadingStatus>Loading benchmark dashboard</LoadingStatus>}
        >
          <BenchmarksPage
            key={navigation.revision}
            selection={selection}
            onChange={changeBenchmark}
          />
        </Suspense>
      )}
    </Layout>
  );
};
