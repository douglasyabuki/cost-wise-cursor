import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ClockAlert, Info } from "lucide-react";
import { useMemo } from "react";

import { AppLink } from "@/components/app-link";
import { BenchmarkMark } from "@/components/benchmarks/benchmark-mark";
import {
  CatalogStatus,
  LoadingStatus,
  RetryStatus,
} from "@/components/benchmarks/benchmark-query-status";
import { MeasurementValue } from "@/components/benchmarks/measurement-value";
import { ConfigurationLabel } from "@/components/benchmarks/ranking/configuration-label";
import { ScoreBar } from "@/components/benchmarks/ranking/score-bar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AiCodingDailyService } from "@/services/ai-coding-daily";
import { DeepSweService } from "@/services/deep-swe";
import { FrontierCodeService } from "@/services/frontier-code";
import { GrokBuildService } from "@/services/grok-build";
import { RampSweBenchService } from "@/services/ramp-swe-bench";
import { TerminalBenchService } from "@/services/terminal-bench";
import {
  type BenchmarkId,
  benchmarkSources,
  getBenchmarkLabel,
} from "@/types-and-constants/benchmark-sources";
import type { CostLeaderboardRow } from "@/types-and-constants/cost-leaderboard";
import type { GrokBuildModelPrice } from "@/types-and-constants/grok-build";
import { formatAiCodingDailyScore } from "@/utils/ai-coding-daily";
import { getBenchmarkDefaults, getBenchmarkUrl } from "@/utils/benchmark-route";
import {
  comparePicksRows,
  getBenchmarkConfigurationView,
  getMatchedConfigIds,
  projectDeepSweRow,
  projectFrontierCodeRow,
} from "@/utils/benchmark-selection";
import { formatChartPercentage } from "@/utils/chart";
import { formatLeaderboardCost } from "@/utils/cost-leaderboard";
import { formatLongDate, getPublicationFreshness } from "@/utils/date";
import {
  formatCost as formatDeepSweCost,
  formatScore as formatDeepSweScore,
} from "@/utils/deep-swe";
import {
  formatFrontierCodeCost,
  formatFrontierCodeScore,
  getFrontierCodePublicationDate,
  getFrontierCodeRows,
} from "@/utils/frontier-code";

interface PicksCandidate {
  id: BenchmarkId;
  rows: readonly CostLeaderboardRow[] | undefined;
  date: string | undefined;
  /** Whether the date is a publisher update or the source's most recent run. */
  dateKind: "updated" | "latest-run";
  resolved: boolean;
  error: boolean;
  fetching: boolean;
  retry: () => void;
}

type Freshness = ReturnType<typeof getPublicationFreshness> | "unknown";

/** Fresh sources first, then pending, then flagged ones. */
const FRESHNESS_ORDER: Record<Freshness, number> = {
  fresh: 0,
  unknown: 1,
  older: 2,
  unavailable: 3,
};

const formatPercentage = (score: number) => formatChartPercentage(score * 100);

const formatters: Record<
  BenchmarkId,
  { score: (score: number) => string; cost: (cost: number) => string }
> = {
  "terminal-bench": { score: formatPercentage, cost: formatLeaderboardCost },
  "deep-swe": { score: formatDeepSweScore, cost: formatDeepSweCost },
  "frontier-code": {
    score: formatFrontierCodeScore,
    cost: formatFrontierCodeCost,
  },
  "ai-coding-daily": {
    score: formatAiCodingDailyScore,
    cost: formatLeaderboardCost,
  },
  "ramp-swe-bench": { score: formatPercentage, cost: formatLeaderboardCost },
};

const getSourceLabel = (id: BenchmarkId) =>
  getBenchmarkLabel(id, undefined, benchmarkSources[id].subset);

const ViewBenchmark = ({
  id,
  waiting,
  className,
}: {
  id: BenchmarkId;
  waiting?: boolean;
  className?: string;
}) => (
  <AppLink
    className={cn("group/view", className)}
    data-restore-pending={waiting ? "" : undefined}
    id={`view-benchmark-${id}`}
    href={getBenchmarkUrl({
      ...getBenchmarkDefaults(id),
      grok: true,
      efficient: true,
      detail: "all",
    })}
  >
    View benchmark
    <ArrowRight
      aria-hidden="true"
      className="size-4 transition-transform group-hover/view:translate-x-0.5 motion-reduce:transition-none"
    />
    <span className="sr-only"> {getSourceLabel(id)}</span>
  </AppLink>
);

/** Shows the source date, with the run-date caveat for run-based sources. */
const SourceDate = ({
  candidate,
  stale,
}: {
  candidate: PicksCandidate;
  stale: boolean;
}) => {
  const formatted = formatLongDate(candidate.date);
  const source = benchmarkSources[candidate.id];
  const reason = "coverageReason" in source ? source.coverageReason : undefined;
  if (!formatted) return <span>Date unavailable</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className={cn(stale && "text-destructive")}>
        {candidate.dateKind === "latest-run" ? "Latest run" : "Updated"}{" "}
        {formatted}
      </span>
      {reason && (
        <Tooltip>
          <TooltipTrigger
            aria-label={`About this date: ${reason}`}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-grid size-5 place-items-center rounded-sm outline-none focus-visible:ring-2"
            type="button"
          >
            <Info aria-hidden="true" className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent className="max-w-64">{reason}</TooltipContent>
        </Tooltip>
      )}
    </span>
  );
};

const CandidateStatus = ({ candidate }: { candidate: PicksCandidate }) => {
  if (candidate.error) {
    return (
      <RetryStatus busy={candidate.fetching} retry={candidate.retry}>
        {candidate.resolved
          ? "Couldn’t refresh this benchmark. Showing the last loaded results."
          : "Couldn’t verify this benchmark’s date or results."}
      </RetryStatus>
    );
  }
  return candidate.resolved ? null : (
    <LoadingStatus>Checking date</LoadingStatus>
  );
};

const PicksCard = ({
  candidate,
  catalog,
  freshness,
}: {
  candidate: PicksCandidate;
  catalog: readonly GrokBuildModelPrice[] | undefined;
  freshness: Freshness;
}) => {
  const stale = freshness === "older" || freshness === "unavailable";
  const { id, rows } = candidate;
  const source = benchmarkSources[id];
  const format = formatters[id];
  const headingId = `picks-${id}`;
  const picks = useMemo(() => {
    if (!catalog || !rows) return undefined;
    return getBenchmarkConfigurationView(rows, (row) => row, {
      preset: getMatchedConfigIds(rows, catalog),
      efficient: true,
    }).visibleRows.sort(comparePicksRows);
  }, [rows, catalog]);

  return (
    <Card aria-labelledby={headingId} role="region" size="sm">
      <CardHeader className="items-center">
        <div className="flex min-w-0 items-start gap-3">
          <BenchmarkMark id={id} />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <CardTitle className="text-base font-semibold tracking-tight">
                <h2 id={headingId}>{getSourceLabel(id)}</h2>
              </CardTitle>
              {candidate.resolved && (
                <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <SourceDate candidate={candidate} stale={stale} />
                  {stale && (
                    <Badge variant="destructive">
                      <ClockAlert aria-hidden="true" data-icon="inline-start" />
                      Outside the 1-month freshness window
                    </Badge>
                  )}
                </CardDescription>
              )}
            </div>
            <p className="text-muted-foreground max-w-3xl text-xs leading-5">
              {source.scope}
            </p>
          </div>
        </div>
        <CardAction className="self-center">
          <ViewBenchmark
            id={id}
            waiting={!candidate.resolved && !candidate.error}
          />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <CandidateStatus candidate={candidate} />
        {picks?.length === 0 && (
          <p className="text-muted-foreground text-sm">
            No Grok Build configurations in this benchmark
          </p>
        )}
        {picks && picks.length > 0 && (
          <Table aria-labelledby={headingId}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground h-8 pl-0 text-xs md:w-[28%]">
                  Model
                </TableHead>
                <TableHead className="text-muted-foreground hidden h-8 text-xs md:table-cell">
                  Harness and effort
                </TableHead>
                <TableHead className="text-muted-foreground h-8 text-xs sm:w-[34%]">
                  {source.scoreLabel}
                </TableHead>
                <TableHead className="text-muted-foreground h-8 pr-0 text-right text-xs">
                  {source.costLabel}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {picks.map((row) => (
                <TableRow key={row.config}>
                  <TableCell className="max-w-0 py-1.5 pl-0">
                    <span
                      className="block truncate font-medium"
                      title={row.model}
                    >
                      {row.model}
                    </span>
                    <ConfigurationLabel
                      className="text-muted-foreground mt-0.5 text-xs md:hidden"
                      effort={row.effort}
                      harness={row.harness}
                    />
                  </TableCell>
                  <TableCell className="hidden max-w-0 py-1.5 md:table-cell">
                    <ConfigurationLabel
                      effort={row.effort}
                      harness={row.harness}
                    />
                  </TableCell>
                  <TableCell className="py-1.5 [&_[data-score-track]]:hidden sm:[&_[data-score-track]]:block">
                    <ScoreBar
                      model={row.model}
                      score={row.score}
                      value={format.score(row.score)}
                    />
                  </TableCell>
                  <TableCell className="py-1.5 pr-0 text-right [&>div]:items-end">
                    <MeasurementValue
                      value={row.cost === null ? "—" : format.cost(row.cost)}
                      note={row.cost === null ? "Unavailable" : undefined}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

/**
 * Shows Grok Build picks for every benchmark using the shared query cache.
 * Benchmarks updated or run within the past month come first; older ones are
 * flagged as outside the freshness window.
 * @returns The shortlist home page with one card per benchmark.
 */
export const PicksPage = () => {
  const terminal = useQuery(TerminalBenchService.getLeaderboard());
  const deep = useQuery(
    DeepSweService.getLeaderboard(benchmarkSources["deep-swe"].versions[0]),
  );
  const frontier = useQuery(
    FrontierCodeService.getLeaderboard(
      benchmarkSources["frontier-code"].versions[0],
    ),
  );
  const history = useQuery(FrontierCodeService.getChangelog());
  const codingDaily = useQuery(AiCodingDailyService.getLeaderboard());
  const ramp = useQuery(RampSweBenchService.getLeaderboard());
  const catalog = useQuery(GrokBuildService.getModelPrices());
  const deepRows = useMemo(
    () => deep.data?.rows.map(projectDeepSweRow),
    [deep.data],
  );
  const frontierRows = useMemo(
    () =>
      frontier.data &&
      getFrontierCodeRows(
        frontier.data,
        benchmarkSources["frontier-code"].subset,
      ).map(projectFrontierCodeRow),
    [frontier.data],
  );
  const frontierDate = getFrontierCodePublicationDate(
    history.data,
    frontier.data?.models ?? [],
  );
  const candidates: PicksCandidate[] = [
    {
      id: "terminal-bench",
      rows: terminal.data?.rows,
      date: terminal.data?.updatedAt,
      dateKind: "updated",
      resolved: !!terminal.data,
      error: terminal.isError,
      fetching: terminal.isFetching,
      retry: () => void terminal.refetch(),
    },
    {
      id: "deep-swe",
      rows: deepRows,
      date: deep.data?.generated_at,
      dateKind: "updated",
      resolved: !!deep.data,
      error: deep.isError,
      fetching: deep.isFetching,
      retry: () => void deep.refetch(),
    },
    {
      id: "frontier-code",
      rows: frontierRows,
      date: frontierDate,
      dateKind: "updated",
      resolved: !!frontier.data && !!history.data,
      error: frontier.isError || history.isError,
      fetching: frontier.isFetching || history.isFetching,
      retry: () => {
        if (frontier.isError) void frontier.refetch();
        if (history.isError) void history.refetch();
      },
    },
    {
      id: "ai-coding-daily",
      rows: codingDaily.data?.rows,
      date: codingDaily.data?.latestRun,
      dateKind: "latest-run",
      resolved: !!codingDaily.data,
      error: codingDaily.isError,
      fetching: codingDaily.isFetching,
      retry: () => void codingDaily.refetch(),
    },
    {
      id: "ramp-swe-bench",
      rows: ramp.data?.rows,
      date: ramp.data?.latestRun,
      dateKind: "latest-run",
      resolved: !!ramp.data,
      error: ramp.isError,
      fetching: ramp.isFetching,
      retry: () => void ramp.refetch(),
    },
  ];
  const today = new Date();
  const cards = candidates
    .map((candidate) => ({
      candidate,
      freshness: (candidate.resolved
        ? getPublicationFreshness(candidate.date, today)
        : "unknown") as Freshness,
    }))
    .sort(
      (first, second) =>
        FRESHNESS_ORDER[first.freshness] - FRESHNESS_ORDER[second.freshness],
    );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="flex max-w-2xl flex-col gap-2">
        <p className="text-primary font-mono text-xs font-medium tracking-wider uppercase">
          Shortlist · 1-month freshness window
        </p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
          Grok Build shortlist
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          The most cost-efficient Grok Build configurations on each benchmark.
          Benchmarks without an update or run in the past month are flagged and
          listed last.
        </p>
      </header>
      <CatalogStatus query={catalog} />
      <div className="flex flex-col gap-4">
        {cards.map(({ candidate, freshness }) => (
          <PicksCard
            key={candidate.id}
            candidate={candidate}
            catalog={catalog.data}
            freshness={freshness}
          />
        ))}
      </div>
    </div>
  );
};
