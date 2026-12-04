import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { AiCodingDailyDashboard } from "@/components/benchmarks/ai-coding-daily/ai-coding-daily-dashboard";
import { BenchmarkMark } from "@/components/benchmarks/benchmark-mark";
import {
  CatalogStatus,
  LoadingStatus,
  RetryStatus,
} from "@/components/benchmarks/benchmark-query-status";
import { BenchmarkSource } from "@/components/benchmarks/benchmark-source";
import { BenchmarkSwitcher } from "@/components/benchmarks/benchmark-switcher";
import { DeepSweDashboard } from "@/components/benchmarks/deep-swe/deep-swe-dashboard";
import { BenchmarkToggleFilter } from "@/components/benchmarks/filters/benchmark-toggle-filter";
import { FrontierCodeDashboard } from "@/components/benchmarks/frontier-code/frontier-code-dashboard";
import { RampSweBenchDashboard } from "@/components/benchmarks/ramp-swe-bench/ramp-swe-bench-dashboard";
import { TerminalBenchDashboard } from "@/components/benchmarks/terminal-bench/terminal-bench-dashboard";
import { AiCodingDailyService } from "@/services/ai-coding-daily";
import { DeepSweService } from "@/services/deep-swe";
import { FrontierCodeService } from "@/services/frontier-code";
import { GrokBuildService } from "@/services/grok-build";
import { RampSweBenchService } from "@/services/ramp-swe-bench";
import { TerminalBenchService } from "@/services/terminal-bench";
import {
  benchmarkSources,
  getBenchmarkLabel,
} from "@/types-and-constants/benchmark-sources";
import type { DashboardControls } from "@/types-and-constants/dashboard-controls";
import type { DeepSweVersion } from "@/types-and-constants/deep-swe";
import type {
  FrontierCodeSubset,
  FrontierCodeVersion,
} from "@/types-and-constants/frontier-code";
import {
  type BenchmarkSelection,
  getBenchmarkDefaults,
} from "@/utils/benchmark-route";
import { getPublicationFreshness } from "@/utils/date";
import {
  formatFrontierCodeSubset,
  getFrontierCodePublicationDate,
} from "@/utils/frontier-code";

interface BenchmarksPageProps {
  selection: BenchmarkSelection;
  onChange: (change: Partial<BenchmarkSelection>, replace?: boolean) => void;
}

/**
 * Displays the dashboard and publisher history for the current shareable selection.
 * @param props - Validated route controls and change handler. Source corrections replace history.
 * @returns The benchmark picker, metadata, filters, chart, and ranking.
 */
export const BenchmarksPage = ({
  selection,
  onChange,
}: BenchmarksPageProps) => {
  const { id, version, subset: preferredSubset } = selection;
  const source = benchmarkSources[id];
  const deepVersion = (
    id === "deep-swe" ? version : benchmarkSources["deep-swe"].versions[0]
  ) as DeepSweVersion;
  const frontierVersion = (
    id === "frontier-code"
      ? version
      : benchmarkSources["frontier-code"].versions[0]
  ) as FrontierCodeVersion;
  const terminal = useQuery({
    ...TerminalBenchService.getLeaderboard(),
    enabled: id === "terminal-bench",
  });
  const ai = useQuery({
    ...AiCodingDailyService.getLeaderboard(),
    enabled: id === "ai-coding-daily",
  });
  const ramp = useQuery({
    ...RampSweBenchService.getLeaderboard(),
    enabled: id === "ramp-swe-bench",
  });
  const deep = useQuery({
    ...DeepSweService.getLeaderboard(deepVersion),
    enabled: id === "deep-swe",
  });
  const deepHistory = useQuery({
    ...DeepSweService.getChangelog(),
    enabled: id === "deep-swe",
  });
  const frontier = useQuery({
    ...FrontierCodeService.getLeaderboard(frontierVersion),
    enabled: id === "frontier-code",
  });
  const frontierHistory = useQuery({
    ...FrontierCodeService.getChangelog(),
    enabled: id === "frontier-code",
  });
  const catalog = useQuery(GrokBuildService.getModelPrices());

  const costQuery = {
    "terminal-bench": terminal,
    "ai-coding-daily": ai,
    "ramp-swe-bench": ramp,
  };
  const costDashboards = {
    "terminal-bench": TerminalBenchDashboard,
    "ai-coding-daily": AiCodingDailyDashboard,
    "ramp-swe-bench": RampSweBenchDashboard,
  };
  const cost =
    id in costQuery ? costQuery[id as keyof typeof costQuery] : undefined;
  const CostDashboard =
    id in costDashboards
      ? costDashboards[id as keyof typeof costDashboards]
      : undefined;
  const activeQuery = cost ?? (id === "deep-swe" ? deep : frontier);
  const subsets = id === "frontier-code" ? frontier.data?.subsets : undefined;
  const needsSubsetCorrection =
    !!subsets &&
    preferredSubset === "extended" &&
    subsets.extended === undefined;
  const subset = (
    needsSubsetCorrection ? "main" : preferredSubset
  ) as FrontierCodeSubset;
  const history =
    id === "deep-swe"
      ? deepHistory
      : id === "frontier-code"
        ? frontierHistory
        : undefined;
  const changelog =
    id === "deep-swe"
      ? deepHistory.data
      : id === "frontier-code"
        ? frontierHistory.data?.entries
        : undefined;
  const publicationDate =
    cost?.data?.updatedAt ??
    (id === "deep-swe"
      ? deep.data?.generated_at
      : id === "frontier-code" &&
          frontierVersion === "v2.0" &&
          subset === "main" &&
          frontier.data
        ? getFrontierCodePublicationDate(
            frontierHistory.data,
            frontier.data.models,
          )
        : undefined);
  const updatedAt =
    getPublicationFreshness(publicationDate) === "unavailable"
      ? undefined
      : publicationDate;

  useEffect(() => {
    if (needsSubsetCorrection) onChange({ subset: "main" }, true);
  }, [needsSubsetCorrection, onChange]);

  const controls: DashboardControls = {
    grok: selection.grok,
    efficient: selection.efficient,
    detail: selection.detail,
    onChange,
  };
  const dashboardProps = { controls, grokBuildModelPrices: catalog.data };
  const dashboardKey = `${id}/${version}/${subset ?? ""}`;
  const label = getBenchmarkLabel(
    id,
    version,
    id === "ramp-swe-bench" ? preferredSubset : undefined,
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-3 border-b pb-5">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-center gap-3">
            <BenchmarkMark
              className="size-11 rounded-lg [&_img]:size-7 [&_svg]:size-5"
              id={id}
            />
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                {label}
              </h1>
              <BenchmarkSource
                key={id}
                changelog={changelog}
                historyLink={
                  "historyLink" in source ? source.historyLink : undefined
                }
                latestRun={
                  cost?.data?.latestRun ??
                  (id === "deep-swe"
                    ? deep.data?.latest_job?.finished_at
                    : undefined)
                }
                sourceUrl={source.sourceUrl}
                updatedAt={updatedAt}
              />
            </div>
          </div>
          <BenchmarkSwitcher
            value={id}
            onValueChange={(next) => {
              const defaults = getBenchmarkDefaults(next);
              onChange({
                id: defaults.id,
                version: defaults.version,
                subset: defaults.subset,
              });
            }}
          />
        </div>
        {history?.isError && (
          <RetryStatus busy={history.isFetching} retry={history.refetch}>
            {history.data
              ? "Couldn’t refresh the changelog. Showing the last loaded history."
              : "Couldn’t load the changelog"}
          </RetryStatus>
        )}
      </div>
      {(source.versions.length > 1 || subsets) && (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          {source.versions.length > 1 && (
            <div className="grid gap-1">
              <span className="text-muted-foreground text-xs">Version</span>
              <BenchmarkToggleFilter
                label="Benchmark version"
                options={source.versions.map((value) => ({
                  label: value,
                  value,
                }))}
                value={version}
                onChange={(version) =>
                  onChange({ version, subset: source.subset })
                }
              />
            </div>
          )}
          {subsets && (
            <div className="grid gap-1">
              <span className="text-muted-foreground text-xs">Subset</span>
              {subsets.extended === undefined ? (
                <span className="flex h-8 items-center text-sm">
                  {formatFrontierCodeSubset("main", subsets.main)}
                </span>
              ) : (
                <BenchmarkToggleFilter
                  label="FrontierCode subset"
                  options={[
                    {
                      value: "main",
                      label: formatFrontierCodeSubset("main", subsets.main),
                    },
                    {
                      value: "extended",
                      label: formatFrontierCodeSubset(
                        "extended",
                        subsets.extended,
                      ),
                    },
                  ]}
                  value={subset}
                  onChange={(subset) => onChange({ subset })}
                />
              )}
            </div>
          )}
        </div>
      )}
      <CatalogStatus query={catalog} />
      {activeQuery.isPending && (
        <LoadingStatus>Loading {source.name} leaderboard</LoadingStatus>
      )}
      {activeQuery.isError && (
        <RetryStatus busy={activeQuery.isFetching} retry={activeQuery.refetch}>
          {activeQuery.data
            ? "Couldn’t refresh this benchmark. Showing the last loaded results."
            : `Couldn’t load the ${source.name} leaderboard`}
        </RetryStatus>
      )}
      {cost?.data && CostDashboard && (
        <CostDashboard
          key={dashboardKey}
          {...dashboardProps}
          leaderboard={cost.data}
        />
      )}
      {id === "deep-swe" && deep.data && (
        <DeepSweDashboard
          key={dashboardKey}
          {...dashboardProps}
          leaderboard={deep.data}
          version={deepVersion}
        />
      )}
      {id === "frontier-code" && frontier.data && (
        <FrontierCodeDashboard
          key={dashboardKey}
          {...dashboardProps}
          leaderboard={frontier.data}
          version={frontierVersion}
          subset={subset}
        />
      )}
    </div>
  );
};
