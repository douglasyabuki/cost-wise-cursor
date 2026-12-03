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
import type { GrokBuildModelPrice } from "@/types-and-constants/grok-build";
import { getReasoningEffortOrder } from "@/utils/deep-swe";
import {
  getGrokBuildFilterConfigs,
  matchLeaderboardRows,
} from "@/utils/grok-build-model-match";
import { getLessEfficientConfigIds } from "@/utils/model-efficiency";

/**
 * Live data supplied to a source-specific cost dashboard.
 * @property leaderboard - Validated configurations, timestamps, and benchmark metrics.
 * @property grokBuildModelPrices - Optional Grok Build catalog used for the availability preset.
 */
export interface CostLeaderboardDashboardProps {
  leaderboard: CostLeaderboard;
  grokBuildModelPrices?: readonly GrokBuildModelPrice[];
}

/** Metric labels, chart copy, and optional ranking preferences for a source. */
interface DashboardProps extends CostLeaderboardDashboardProps {
  id: string;
  name: string;
  scoreLabel: string;
  costLabel: string;
  description: string;
  rankingScoreLabel?: string;
  sampleLabel?: string;
  formatScore?: (score: number) => string;
}

const getConfigurations = (
  rows: CostLeaderboard["rows"],
  grokBuildModelPrices: readonly GrokBuildModelPrice[] | undefined,
) => {
  const matched = matchLeaderboardRows(
    rows,
    grokBuildModelPrices ?? [],
    (model) => model.model,
  );
  const optionsByModel = new Map<string, ModelConfigurationOption[]>();
  const configurations = rows.map((row) => {
    const configurationLabel =
      [row.harness, row.effort].filter(Boolean).join(" · ") || "Unspecified";
    const lineGroup =
      row.harness && row.effort
        ? JSON.stringify([row.model, row.harness])
        : row.config;
    const options = optionsByModel.get(row.model) ?? [];
    options.push({
      config: row.config,
      effort: row.effort ?? "unspecified",
      harness: row.harness,
      title: `${row.model} · ${configurationLabel}`,
    });
    optionsByModel.set(row.model, options);

    return { ...row, configurationLabel, lineGroup };
  });
  const models: ModelConfigurationGroup[] = [...optionsByModel]
    .map(([model, options]) => ({
      model,
      rows: options.sort(
        (first, second) =>
          getReasoningEffortOrder(first.effort) -
          getReasoningEffortOrder(second.effort),
      ),
    }))
    .sort((first, second) => first.model.localeCompare(second.model));
  return {
    configurations,
    models,
    ...getGrokBuildFilterConfigs(matched),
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

/**
 * Renders a benchmark's chart, ranking, and shared configuration filters.
 * @param props - Source-specific metadata and the loaded benchmark and Grok Build datasets.
 * @returns A dashboard with local selection state, initially showing all configurations.
 */
export const CostLeaderboardDashboard = ({
  id,
  name,
  scoreLabel,
  costLabel,
  description,
  rankingScoreLabel,
  sampleLabel,
  formatScore,
  leaderboard,
  grokBuildModelPrices,
}: DashboardProps) => {
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [efficientOnly, setEfficientOnly] = useState(false);
  const {
    configurations,
    models,
    grokBuildConfigs,
    grokBuildMatchedCount,
    chartConfigs,
  } = useMemo(
    () => getConfigurations(leaderboard.rows, grokBuildModelPrices),
    [leaderboard.rows, grokBuildModelPrices],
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
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <ModelEfficiencyToggle
          hiddenConfigurationCount={hiddenConfigIds.size}
          modelCount={new Set(selectedRows.map((row) => row.model)).size}
          onShowMoreEfficientOnlyChange={setEfficientOnly}
          showMoreEfficientOnly={efficientOnly}
        />
        <ModelConfigurationFilter
          grokBuildMatchedCount={grokBuildMatchedCount}
          hiddenConfigIds={hiddenConfigIds}
          models={models}
          onHideAll={() => selectConfigs(new Set())}
          onSelectGrokBuildModels={() => selectConfigs(grokBuildConfigs)}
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
          totalCount={configurations.length}
        />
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
