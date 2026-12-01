import { useQuery } from "@tanstack/react-query";
import {
  CheckIcon,
  CircleCheck,
  CircleXIcon,
  ListChecksIcon,
  RotateCcwIcon,
  SquareTerminalIcon,
  TimerIcon,
} from "lucide-react";
import { useState } from "react";

import { AiCodingDailyDashboard } from "@/components/benchmarks/ai-coding-daily/ai-coding-daily-dashboard";
import { DeepSweDashboard } from "@/components/benchmarks/deep-swe/deep-swe-dashboard";
import { FrontierCodeDashboard } from "@/components/benchmarks/frontier-code/frontier-code-dashboard";
import { RampSweBenchDashboard } from "@/components/benchmarks/ramp-swe-bench/ramp-swe-bench-dashboard";
import { TerminalBenchDashboard } from "@/components/benchmarks/terminal-bench/terminal-bench-dashboard";
import { LogoMark } from "@/components/logo-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AiCodingDailyService } from "@/services/ai-coding-daily";
import { CursorService } from "@/services/cursor";
import { DeepSweService } from "@/services/deep-swe";
import { FrontierCodeService } from "@/services/frontier-code";
import { RampSweBenchService } from "@/services/ramp-swe-bench";
import { TerminalBenchService } from "@/services/terminal-bench";
import type { DeepSweVersion } from "@/types-and-constants/deep-swe";
import type {
  FrontierCodeSubset,
  FrontierCodeVersion,
} from "@/types-and-constants/frontier-code";

interface DataSourceStatusProps {
  error: unknown;
  isPending: boolean;
  label: string;
  onRetry: () => void;
}

const benchmarkOptions = [
  {
    id: "terminal-bench",
    label: "Terminal-Bench 4.1",
    description:
      "Real-world terminal tasks scored by how often agents complete them.",
    icon: SquareTerminalIcon,
    Dashboard: TerminalBenchDashboard,
  },
  {
    id: "deep-swe",
    label: "DeepSWE",
    description:
      "Original, long-horizon engineering tasks across diverse repositories, verified by software behavior.",
    logo: "deep-swe",
  },
  {
    id: "frontier-code",
    label: "FrontierCode",
    description:
      "A mergeability benchmark: would a maintainer actually merge the change?",
    logo: "frontier",
  },
  {
    id: "ai-coding-daily",
    label: "AI Coding Daily",
    description:
      "Frequent coding evaluations scored on implementation quality.",
    icon: TimerIcon,
    Dashboard: AiCodingDailyDashboard,
  },
  {
    id: "ramp-swe-bench",
    label: "Ramp SWE-Bench",
    description:
      "Real GitHub issues solved with each model’s native agent harness.",
    icon: ListChecksIcon,
    Dashboard: RampSweBenchDashboard,
  },
] as const;

type BenchmarkId = (typeof benchmarkOptions)[number]["id"];

/**
 * Returns a readable error message.
 *
 * @param error - Error returned by a query.
 * @returns A readable error message.
 */
const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Could not load data";

/**
 * Displays the state of an individual data source.
 *
 * @param props - Data source query state.
 * @returns A status element for the data source.
 */
const DataSourceStatus = ({
  error,
  isPending,
  label,
  onRetry,
}: DataSourceStatusProps) => {
  const hasError = error != null;

  if (isPending) {
    return (
      <Badge
        aria-label={`${label}: Loading`}
        className="h-8 gap-2 rounded-full px-3"
        role="status"
        variant="secondary"
      >
        <Spinner aria-hidden="true" />
        <span>{label}</span>
      </Badge>
    );
  }

  if (hasError) {
    const errorMessage = getErrorMessage(error);

    return (
      <Button
        aria-label={`${label}: ${errorMessage}. Retry`}
        className="border-destructive/30 bg-destructive/5 text-destructive hover:bg-destructive/10 hover:text-destructive h-8 gap-2 rounded-full px-3 shadow-none"
        onClick={onRetry}
        size="sm"
        title={`${errorMessage}. Click to retry.`}
        type="button"
        variant="outline"
      >
        <CircleXIcon aria-hidden="true" />
        <span>{label}</span>
        <span aria-hidden="true" className="bg-destructive/30 h-4 w-px" />
        <RotateCcwIcon aria-hidden="true" />
      </Button>
    );
  }

  return (
    <Badge
      aria-label={`${label}: Ready`}
      className="h-8 gap-2 rounded-full px-3"
      role="status"
      variant="secondary"
    >
      <CircleCheck aria-hidden="true" className="text-(--color-success)" />
      <span>{label}</span>
    </Badge>
  );
};

/**
 * Displays the benchmark dashboards and their independent data-source states.
 *
 * Terminal-Bench 4.1 is the default. Query results remain cached while the user
 * switches benchmarks, versions, or FrontierCode subsets.
 *
 * @returns The main application content.
 */
export const HomePage = () => {
  const [benchmark, setBenchmark] = useState<BenchmarkId>("terminal-bench");
  const [deepSweVersion, setDeepSweVersion] = useState<DeepSweVersion>("v1.1");
  const [frontierCodeVersion, setFrontierCodeVersion] =
    useState<FrontierCodeVersion>("v2.0");
  const [frontierCodeSubset, setFrontierCodeSubset] =
    useState<FrontierCodeSubset>("main");

  const deepSweQuery = useQuery(DeepSweService.getLeaderboard(deepSweVersion));
  const deepSweChangelogQuery = useQuery(DeepSweService.getChangelog());
  const frontierCodeQuery = useQuery({
    ...FrontierCodeService.getLeaderboard(),
    enabled: benchmark === "frontier-code",
  });
  const frontierCodeChangelogQuery = useQuery({
    ...FrontierCodeService.getChangelog(),
    enabled: benchmark === "frontier-code",
  });
  const cursorQuery = useQuery(CursorService.getModelPrices());
  const terminalBenchQuery = useQuery({
    ...TerminalBenchService.getLeaderboard(),
    enabled: benchmark === "terminal-bench",
  });
  const aiCodingDailyQuery = useQuery({
    ...AiCodingDailyService.getLeaderboard(),
    enabled: benchmark === "ai-coding-daily",
  });
  const rampSweBenchQuery = useQuery({
    ...RampSweBenchService.getLeaderboard(),
    enabled: benchmark === "ramp-swe-bench",
  });
  const costBenchmarkQueries = {
    "terminal-bench": terminalBenchQuery,
    "ai-coding-daily": aiCodingDailyQuery,
    "ramp-swe-bench": rampSweBenchQuery,
  };
  const selectedOption = benchmarkOptions.find(
    (option) => option.id === benchmark,
  );
  const costBenchmark =
    selectedOption && "Dashboard" in selectedOption
      ? { ...selectedOption, query: costBenchmarkQueries[selectedOption.id] }
      : undefined;

  return (
    <div className="container">
      <div className="mb-10 flex flex-col gap-4 border-b pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-1">
            <LogoMark name="cost-wise" className="size-10 object-contain" />
            <h1 className="text-3xl leading-tight font-semibold tracking-tight">
              Cost Wise Cursor
            </h1>
          </div>
          <p className="text-muted-foreground mt-2 text-sm leading-6 sm:text-base">
            Compare models available in Cursor across coding benchmarks, with
            performance, cost efficiency, and reasoning effort side by side.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <h2
            className="text-xl leading-tight font-semibold tracking-tight"
            id="benchmark-picker-heading"
          >
            Choose a benchmark
          </h2>
        </div>

        <div
          aria-labelledby="benchmark-picker-heading"
          className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3"
          role="group"
        >
          {benchmarkOptions.map((option) => {
            const isSelected = benchmark === option.id;

            return (
              <Button
                aria-pressed={isSelected}
                className="h-auto items-start justify-between gap-3 rounded-xl p-3 text-left whitespace-normal active:not-aria-[haspopup]:translate-y-0! sm:min-h-24 sm:p-4"
                key={option.id}
                onClick={() => setBenchmark(option.id)}
                type="button"
                variant={isSelected ? "secondary" : "outline"}
              >
                <span className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="bg-muted text-foreground mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg"
                  >
                    {"logo" in option ? (
                      <LogoMark
                        alt=""
                        className="size-5 object-contain"
                        name={option.logo}
                      />
                    ) : (
                      <option.icon className="size-5" />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col items-start gap-1">
                    <span className="font-semibold">{option.label}</span>
                    <span className="text-muted-foreground text-xs leading-5 font-normal">
                      {option.description}
                    </span>
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="border-border mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border"
                >
                  {isSelected && <CheckIcon />}
                </span>
              </Button>
            );
          })}
        </div>

        {costBenchmark && (
          <div className="min-w-0">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl leading-tight font-semibold tracking-tight">
                {costBenchmark.label} leaderboard
              </h2>
              <div
                aria-label={`${costBenchmark.label} data source status`}
                className="flex flex-wrap gap-2"
              >
                <DataSourceStatus
                  error={costBenchmark.query.error}
                  isPending={costBenchmark.query.isFetching}
                  label={costBenchmark.label}
                  onRetry={() => void costBenchmark.query.refetch()}
                />
                <DataSourceStatus
                  error={cursorQuery.error}
                  isPending={cursorQuery.isPending}
                  label="Cursor pricing"
                  onRetry={() => void cursorQuery.refetch()}
                />
              </div>
            </div>

            {costBenchmark.query.data ? (
              <>
                {costBenchmark.query.isError && (
                  <p
                    className="text-muted-foreground mb-4 text-sm"
                    role="status"
                  >
                    The refresh failed. Showing the last loaded results.
                  </p>
                )}
                <costBenchmark.Dashboard
                  cursorModelPrices={cursorQuery.data}
                  key={costBenchmark.id}
                  leaderboard={costBenchmark.query.data}
                />
              </>
            ) : costBenchmark.query.isError ? (
              <div
                className="border-destructive/50 bg-destructive/5 flex min-h-48 flex-col items-center justify-center gap-3 border p-6 text-center"
                role="alert"
              >
                <div>
                  <p className="font-medium">
                    Could not load the {costBenchmark.label} leaderboard
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {getErrorMessage(costBenchmark.query.error)}
                  </p>
                </div>
                <Button
                  onClick={() => void costBenchmark.query.refetch()}
                  type="button"
                  variant="outline"
                >
                  Try again
                </Button>
              </div>
            ) : (
              <div
                className="border-border text-muted-foreground flex min-h-96 items-center justify-center border text-sm"
                role="status"
              >
                Loading {costBenchmark.label} leaderboard…
              </div>
            )}
          </div>
        )}

        {benchmark === "deep-swe" && (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl leading-tight font-semibold tracking-tight">
                  DeepSWE leaderboard
                </h2>
                <p className="text-muted-foreground mt-1 max-w-2xl text-sm leading-6">
                  Compare agent coding performance with observed benchmark cost,
                  token use, and reasoning effort.
                </p>
              </div>

              <div
                aria-label="DeepSWE data source status"
                className="flex flex-wrap gap-2"
              >
                <DataSourceStatus
                  error={deepSweQuery.error}
                  isPending={deepSweQuery.isPending}
                  label="DeepSWE"
                  onRetry={() => void deepSweQuery.refetch()}
                />
                <DataSourceStatus
                  error={cursorQuery.error}
                  isPending={cursorQuery.isPending}
                  label="Cursor pricing"
                  onRetry={() => void cursorQuery.refetch()}
                />
              </div>
            </div>

            {deepSweQuery.isPending && (
              <div
                className="border-border text-muted-foreground flex min-h-96 items-center justify-center border text-sm"
                role="status"
              >
                Loading DeepSWE leaderboard…
              </div>
            )}

            {deepSweQuery.isError && (
              <div
                className="border-destructive/50 bg-destructive/5 flex min-h-48 flex-col items-center justify-center gap-3 border p-6 text-center"
                role="alert"
              >
                <div>
                  <p className="font-medium">
                    Could not load the DeepSWE leaderboard
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {getErrorMessage(deepSweQuery.error)}
                  </p>
                </div>
                <Button
                  onClick={() => void deepSweQuery.refetch()}
                  type="button"
                  variant="outline"
                >
                  Try again
                </Button>
              </div>
            )}

            {deepSweQuery.isSuccess && (
              <DeepSweDashboard
                cursorModelPrices={cursorQuery.data}
                changelog={deepSweChangelogQuery.data}
                leaderboard={deepSweQuery.data}
                onVersionChange={setDeepSweVersion}
                version={deepSweVersion}
              />
            )}
          </div>
        )}

        {benchmark === "frontier-code" && (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl leading-tight font-semibold tracking-tight">
                  FrontierCode dashboard
                </h2>
                <p className="text-muted-foreground mt-1 max-w-2xl text-sm leading-6">
                  Explore Cognition’s FrontierCode score and benchmark-cost
                  trade-offs.
                </p>
              </div>

              <div
                aria-label="FrontierCode data source status"
                className="flex flex-wrap gap-2"
              >
                <DataSourceStatus
                  error={frontierCodeQuery.error}
                  isPending={frontierCodeQuery.isPending}
                  label="FrontierCode"
                  onRetry={() => void frontierCodeQuery.refetch()}
                />
                <DataSourceStatus
                  error={cursorQuery.error}
                  isPending={cursorQuery.isPending}
                  label="Cursor pricing"
                  onRetry={() => void cursorQuery.refetch()}
                />
              </div>
            </div>

            {frontierCodeQuery.isPending && (
              <div
                className="border-border text-muted-foreground flex min-h-96 items-center justify-center border text-sm"
                role="status"
              >
                Loading FrontierCode leaderboard…
              </div>
            )}

            {frontierCodeQuery.isError && (
              <div
                className="border-destructive/50 bg-destructive/5 flex min-h-48 flex-col items-center justify-center gap-3 border p-6 text-center"
                role="alert"
              >
                <div>
                  <p className="font-medium">
                    Could not load the FrontierCode leaderboard
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {getErrorMessage(frontierCodeQuery.error)}
                  </p>
                </div>
                <Button
                  onClick={() => void frontierCodeQuery.refetch()}
                  type="button"
                  variant="outline"
                >
                  Try again
                </Button>
              </div>
            )}

            {frontierCodeQuery.isSuccess && (
              <FrontierCodeDashboard
                cursorModelPrices={cursorQuery.data}
                changelog={frontierCodeChangelogQuery.data}
                leaderboard={frontierCodeQuery.data}
                onSubsetChange={setFrontierCodeSubset}
                onVersionChange={setFrontierCodeVersion}
                subset={frontierCodeSubset}
                version={frontierCodeVersion}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
