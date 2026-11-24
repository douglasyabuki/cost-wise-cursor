import { ExternalLinkIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { CostLeaderboardChart } from "@/components/benchmarks/efficiency/cost-leaderboard-chart";
import {
  ModelConfigurationFilter,
  type ModelConfigurationGroup,
  type ModelConfigurationOption,
} from "@/components/benchmarks/filters/model-configuration-filter";
import { ModelEfficiencyToggle } from "@/components/benchmarks/filters/model-efficiency-toggle";
import { CostLeaderboardRanking } from "@/components/benchmarks/ranking/cost-leaderboard-ranking";
import type { CostLeaderboard } from "@/types-and-constants/cost-leaderboard";
import type { CursorModelPrice } from "@/types-and-constants/cursor";
import { matchLeaderboardRows } from "@/utils/cursor-model-match";
import { formatLongDate } from "@/utils/date";
import { getLessEfficientConfigIds } from "@/utils/model-efficiency";

/**
 * Live data supplied to a source-specific cost dashboard.
 * @property leaderboard - Validated configurations, timestamps, and benchmark metrics.
 * @property cursorModelPrices - Optional Cursor catalog used for the availability presets.
 */
export interface CostLeaderboardDashboardProps {
  leaderboard: CostLeaderboard;
  cursorModelPrices?: readonly CursorModelPrice[];
}

/** Metric labels, documentation, and optional ranking preferences for a source. */
interface DashboardProps extends CostLeaderboardDashboardProps {
  id: string;
  name: string;
  sourceUrl: string;
  scoreLabel: string;
  costLabel: string;
  description: string;
  rankingScoreLabel?: string;
  sampleLabel?: string;
  formatScore?: (score: number) => string;
}

const getConfigurations = (
  rows: CostLeaderboard["rows"],
  cursorModelPrices: readonly CursorModelPrice[] | undefined,
) => {
  const matched = matchLeaderboardRows(
    rows,
    cursorModelPrices ?? [],
    (model) => model.model,
  );
  const optionsByModel = new Map<string, ModelConfigurationOption[]>();
  const cursorConfigs = new Set<string>();
  const cursorMaxIncludedConfigs = new Set<string>();
  const cursorModels = new Set<string>();
  const cursorMaxModels = new Set<string>();
  const configurations = matched.map(({ cursorMatch, ...row }) => {
    const configurationLabel =
      [row.harness, row.effort].filter(Boolean).join(" · ") || "Unspecified";
    const lineGroup =
      row.harness && row.effort
        ? JSON.stringify([row.model, row.harness])
        : row.config;
    const options = optionsByModel.get(row.model) ?? [];
    options.push({
      config: row.config,
      effort: configurationLabel,
      title: `${row.model} · ${configurationLabel}`,
    });
    optionsByModel.set(row.model, options);

    if (cursorMatch) {
      cursorMaxIncludedConfigs.add(row.config);
      if (cursorMatch.cursorModel.requiresLegacyMaxMode) {
        cursorMaxModels.add(row.model);
      } else {
        cursorConfigs.add(row.config);
        cursorModels.add(row.model);
      }
    }
    return { ...row, configurationLabel, lineGroup };
  });
  const models: ModelConfigurationGroup[] = [...optionsByModel]
    .map(([model, rows]) => ({ model, rows }))
    .sort((first, second) => first.model.localeCompare(second.model));
  return {
    configurations,
    models,
    cursorConfigs,
    cursorMaxIncludedConfigs,
    cursorMatchedCount: cursorModels.size,
    cursorMaxMatchedCount: cursorMaxModels.size,
    chartConfigs: configurations
      .filter((row) => row.cost !== null && row.cost > 0)
      .map((row) => ({
        config: row.config,
        model: row.model,
        level: row.configurationLabel,
        harness: row.harness,
        lineGroup: row.lineGroup,
      })),
  };
};

const formatLatestRun = (timestamp: string | undefined): string | null =>
  formatLongDate(
    timestamp && /^\d{4}-\d{2}-\d{2}$/.test(timestamp)
      ? `${timestamp}T00:00:00`
      : timestamp,
  );

/**
 * Renders a benchmark's chart, ranking, provenance, and shared configuration filters.
 * @param props - Source-specific metadata and the loaded benchmark and Cursor datasets.
 * @returns A dashboard with local selection state, initially showing all configurations.
 */
export const CostLeaderboardDashboard = ({
  id,
  name,
  sourceUrl,
  scoreLabel,
  costLabel,
  description,
  rankingScoreLabel,
  sampleLabel,
  formatScore,
  leaderboard,
  cursorModelPrices,
}: DashboardProps) => {
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [efficientOnly, setEfficientOnly] = useState(false);
  const {
    configurations,
    models,
    cursorConfigs,
    cursorMaxIncludedConfigs,
    cursorMatchedCount,
    cursorMaxMatchedCount,
    chartConfigs,
  } = useMemo(
    () => getConfigurations(leaderboard.rows, cursorModelPrices),
    [leaderboard.rows, cursorModelPrices],
  );
  const selectedRows = useMemo(
    () => configurations.filter((row) => !excluded.has(row.config)),
    [configurations, excluded],
  );
  const selectedConfigs = new Set(selectedRows.map((row) => row.config));
  const hiddenConfigIds = efficientOnly
    ? getLessEfficientConfigIds(selectedRows)
    : new Set<string>();
  const visibleRows = efficientOnly
    ? selectedRows.filter((row) => !hiddenConfigIds.has(row.config))
    : selectedRows;
  const latestRun = formatLatestRun(leaderboard.latestRun);

  const setConfigVisibility = (configs: readonly string[], visible: boolean) =>
    setExcluded((current) => {
      const next = new Set(current);
      for (const config of configs) {
        if (visible) next.delete(config);
        else next.add(config);
      }
      return next;
    });

  const selectConfigs = (configs: ReadonlySet<string>) =>
    setExcluded(
      new Set(
        configurations
          .filter((row) => !configs.has(row.config))
          .map((row) => row.config),
      ),
    );

  const getModelConfigs = (model: string) =>
    configurations
      .filter((row) => row.model === model)
      .map((row) => row.config);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
          <a
            className="text-foreground focus-visible:ring-ring inline-flex items-center gap-1 rounded-sm py-1 underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            href={sourceUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            Official leaderboard
            <ExternalLinkIcon aria-hidden="true" className="size-3" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          {latestRun && <span>Latest run {latestRun}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ModelEfficiencyToggle
            hiddenConfigurationCount={hiddenConfigIds.size}
            modelCount={new Set(selectedRows.map((row) => row.model)).size}
            onShowMoreEfficientOnlyChange={setEfficientOnly}
            showMoreEfficientOnly={efficientOnly}
          />
          <ModelConfigurationFilter
            cursorMatchedCount={cursorMatchedCount}
            cursorMaxMatchedCount={cursorMaxMatchedCount}
            hiddenConfigIds={hiddenConfigIds}
            models={models}
            onHideAll={() => selectConfigs(new Set())}
            onSelectCursorModels={() => selectConfigs(cursorConfigs)}
            onSelectCursorModelsWithMax={() =>
              selectConfigs(cursorMaxIncludedConfigs)
            }
            onShowAll={() => setExcluded(new Set())}
            onToggleLevels={(configs, levels) =>
              setExcluded((current) => {
                const next = new Set(current);
                for (const config of configs) {
                  if (levels.has(config)) next.delete(config);
                  else next.add(config);
                }
                return next;
              })
            }
            onToggleModel={(configs) =>
              setConfigVisibility(
                configs,
                !configs.every((config) => selectedConfigs.has(config)),
              )
            }
            selectedConfigs={selectedConfigs}
            showHarnesses
            totalCount={configurations.length}
          />
        </div>
      </div>
      <CostLeaderboardChart
        availableConfigs={chartConfigs}
        costLabel={costLabel}
        description={description}
        id={id}
        name={name}
        onAddConfig={(config) => setConfigVisibility([config], true)}
        onAddModel={(model) =>
          setConfigVisibility(getModelConfigs(model), true)
        }
        onRemoveConfig={(config) => setConfigVisibility([config], false)}
        onRemoveModel={(model) =>
          setConfigVisibility(getModelConfigs(model), false)
        }
        rows={visibleRows}
        scoreLabel={scoreLabel}
        updatedAt={leaderboard.updatedAt}
      />
      <CostLeaderboardRanking
        costLabel={costLabel}
        formatScore={formatScore}
        id={id}
        rows={visibleRows}
        sampleLabel={sampleLabel}
        scoreLabel={rankingScoreLabel ?? scoreLabel}
      />
    </div>
  );
};
