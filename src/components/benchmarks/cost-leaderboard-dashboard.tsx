import { useMemo, useState } from "react";

import { CostLeaderboardChart } from "@/components/benchmarks/efficiency/cost-leaderboard-chart";
import {
  ModelConfigurationFilter,
  type ModelConfigurationGroup,
  type ModelConfigurationOption,
} from "@/components/benchmarks/filters/model-configuration-filter";
import { ModelEfficiencyToggle } from "@/components/benchmarks/filters/model-efficiency-toggle";
import { CostLeaderboardRanking } from "@/components/benchmarks/ranking/cost-leaderboard-ranking";
import {
  type BenchmarkId,
  benchmarkSources,
} from "@/types-and-constants/benchmark-sources";
import type {
  CostLeaderboard,
  CostLeaderboardRow,
} from "@/types-and-constants/cost-leaderboard";
import type { DashboardControls } from "@/types-and-constants/dashboard-controls";
import type { GrokBuildModelPrice } from "@/types-and-constants/grok-build";
import {
  getBenchmarkConfigurationView,
  getMatchedConfigIds,
} from "@/utils/benchmark-selection";
import { getReasoningEffortOrder } from "@/utils/deep-swe";

/**
 * Live data supplied to a source-specific cost dashboard.
 * @property controls - URL-controlled preset, efficiency, detail, and commit callback.
 * @property leaderboard - Validated configurations, timestamps, and benchmark metrics.
 * @property grokBuildModelPrices - Optional Grok Build catalog used for the availability preset.
 */
export interface CostLeaderboardDashboardProps {
  controls: DashboardControls;
  leaderboard: CostLeaderboard;
  grokBuildModelPrices?: readonly GrokBuildModelPrice[];
}

/** Metric labels, chart copy, and optional ranking preferences for a source. */
interface DashboardProps extends CostLeaderboardDashboardProps {
  id: BenchmarkId;
  name: string;
  description: string;
  sampleLabel?: string;
  formatScore?: (score: number) => string;
}

const projectRow = (row: CostLeaderboardRow) => row;

const getConfigurations = (rows: CostLeaderboard["rows"]) => {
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
  description,
  sampleLabel,
  formatScore,
  controls,
  leaderboard,
  grokBuildModelPrices,
}: DashboardProps) => {
  const { configurations, models, chartConfigs } = useMemo(
    () => getConfigurations(leaderboard.rows),
    [leaderboard.rows],
  );
  const source = benchmarkSources[id];
  const { scoreLabel, costLabel } = source;

  const [localSelection, setLocalSelection] = useState<{
    cleared?: boolean;
    overrides?: ReadonlyMap<string, boolean>;
  }>({});
  const grokBuildConfigs = useMemo(
    () => getMatchedConfigIds(configurations, grokBuildModelPrices),
    [configurations, grokBuildModelPrices],
  );
  const { selectedConfigs, hiddenConfigIds, visibleRows } = useMemo(
    () =>
      getBenchmarkConfigurationView(configurations, projectRow, {
        ...localSelection,
        preset: controls.grok ? grokBuildConfigs : undefined,
        efficient: controls.efficient,
      }),
    [
      configurations,
      localSelection,
      controls.grok,
      controls.efficient,
      grokBuildConfigs,
    ],
  );
  const modified = !!localSelection.cleared || !!localSelection.overrides?.size;
  const waitingForCatalog = controls.grok && grokBuildModelPrices === undefined;

  const setVisibility = (
    configs: readonly string[],
    isVisible: (config: string) => boolean,
  ) => {
    setLocalSelection((current) => {
      const overrides = new Map(current.overrides);
      for (const config of configs) overrides.set(config, isVisible(config));
      return { ...current, overrides };
    });
  };

  const applyPreset = (grok: boolean) => {
    setLocalSelection({});
    controls.onChange({ grok });
  };

  const getModelConfigs = (model: string) =>
    configurations
      .filter((row) => row.model === model)
      .map((row) => row.config);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <ModelEfficiencyToggle
          hiddenConfigurationCount={hiddenConfigIds.size}
          onShowMoreEfficientOnlyChange={(efficient) =>
            controls.onChange({ efficient })
          }
          showMoreEfficientOnly={controls.efficient}
        />
        <ModelConfigurationFilter
          grokBuildCount={grokBuildConfigs.size}
          hiddenConfigIds={hiddenConfigIds}
          preset={controls.grok ? "grok-build" : "all"}
          models={models}
          onHideAll={() => setLocalSelection({ cleared: true })}
          modified={modified}
          onPresetChange={(preset) => applyPreset(preset === "grok-build")}
          onToggleLevels={(configs, levels) =>
            setVisibility(configs, (config) => levels.has(config))
          }
          onToggleModel={(configs) =>
            setVisibility(configs, () =>
              configs.some((config) => !selectedConfigs.has(config)),
            )
          }
          selectedConfigs={selectedConfigs}
          totalCount={configurations.length}
        />
      </div>
      {!waitingForCatalog && (
        <CostLeaderboardChart
          availableConfigs={chartConfigs}
          costLabel={costLabel}
          description={description}
          id={id}
          name={name}
          onAddConfig={(config) => setVisibility([config], () => true)}
          onAddModel={(model) =>
            setVisibility(getModelConfigs(model), () => true)
          }
          onRemoveConfig={(config) => setVisibility([config], () => false)}
          onRemoveModel={(model) =>
            setVisibility(getModelConfigs(model), () => false)
          }
          rows={visibleRows}
          scoreLabel={
            "chartScoreLabel" in source ? source.chartScoreLabel : scoreLabel
          }
        />
      )}
      <CostLeaderboardRanking
        costLabel={costLabel}
        formatScore={formatScore}
        id={id}
        rows={visibleRows}
        sampleLabel={sampleLabel}
        scoreLabel={scoreLabel}
        mode={controls.detail}
        onModeChange={(detail) => controls.onChange({ detail })}
        waitingForCatalog={waitingForCatalog}
      />
    </div>
  );
};
