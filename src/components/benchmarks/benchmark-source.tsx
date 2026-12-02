import { ExternalLinkIcon } from "lucide-react";
import type { ReactElement } from "react";

import {
  BenchmarkChangelog,
  type BenchmarkChangelog as ChangelogEntries,
} from "@/components/benchmarks/benchmark-changelog";
import { cn } from "@/lib/utils";
import { formatLongDate, isOlderThanOneMonth } from "@/utils/date";

/**
 * Official source and freshness metadata for a benchmark view.
 * @property sourceUrl - Official leaderboard URL.
 * @property updatedAt - Published leaderboard update timestamp, when available.
 * @property latestRun - Source-reported run timestamp used when no update is available.
 * @property changelog - Optional published history, newest entry first.
 * @property historyLink - Official release notes or a fallback link to the publisher's changelog.
 */
export interface BenchmarkSourceProps {
  sourceUrl: string;
  updatedAt?: string;
  latestRun?: string;
  changelog?: ChangelogEntries;
  historyLink?: { href: string; label: string };
}

const ExternalSourceLink = ({
  href,
  label,
}: {
  href: string;
  label: string;
}) => (
  <a
    className="text-foreground focus-visible:ring-ring inline-flex items-center gap-1 rounded-sm py-1 underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    href={href}
    rel="noopener noreferrer"
    target="_blank"
  >
    {label}
    <ExternalLinkIcon aria-hidden="true" className="size-3" />
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

/**
 * Shows the official leaderboard, its update or run date, and any published history.
 * @param props - Publisher URLs and available leaderboard metadata.
 * @returns A toolbar row that wraps on narrow viewports.
 */
export const BenchmarkSource = ({
  sourceUrl,
  updatedAt,
  latestRun,
  changelog,
  historyLink,
}: BenchmarkSourceProps): ReactElement => {
  const updateDate = updatedAt ?? changelog?.[0]?.date;
  const formattedUpdate = formatLongDate(updateDate);
  const displayDate = formattedUpdate ?? formatLongDate(latestRun);
  const isStale = isOlderThanOneMonth(formattedUpdate ? updateDate : latestRun);

  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <ExternalSourceLink href={sourceUrl} label="Official leaderboard" />
      {displayDate && (
        <span className={cn(isStale && "text-destructive")}>
          {formattedUpdate ? "Updated" : "Latest run"} {displayDate}
          {isStale && (
            <span className="sr-only"> (more than one month old)</span>
          )}
        </span>
      )}
      {changelog?.length ? (
        <BenchmarkChangelog changelog={changelog} />
      ) : historyLink ? (
        <ExternalSourceLink {...historyLink} />
      ) : null}
    </div>
  );
};
