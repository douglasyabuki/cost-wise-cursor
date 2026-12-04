import { type ReactElement, useMemo, useState } from "react";

import { DeepSweEfficiencyChart } from "@/components/benchmarks/deep-swe/deep-swe-efficiency-chart";
import { DeepSwePerformanceRanking } from "@/components/benchmarks/deep-swe/deep-swe-performance-ranking";
import {
  BenchmarkToggleFilter,
  type BenchmarkToggleFilterOption,
} from "@/components/benchmarks/filters/benchmark-toggle-filter";
import { ModelConfigurationFilter } from "@/components/benchmarks/filters/model-configuration-filter";
import { ModelEfficiencyToggle } from "@/components/benchmarks/filters/model-efficiency-toggle";
import type { DashboardControls } from "@/types-and-constants/dashboard-controls";
import type {
  DeepSweLeaderboard,
  DeepSweLeaderboardRow,
  DeepSweVersion,
  EfficiencyMetric,
} from "@/types-and-constants/deep-swe";
import type { GrokBuildModelPrice } from "@/types-and-constants/grok-build";
import {
  getBenchmarkConfigurationView,
  getMatchedConfigIds,
  projectDeepSweRow,
} from "@/utils/benchmark-selection";
import {
  compareModelNames,
  getReasoningEffort,
  getReasoningEffortOrder,
} from "@/utils/deep-swe";

/**
 * DeepSWE data and controlled version selection with optional Grok Build pricing.
 * Individual configuration edits and the chart metric are managed locally.
 *
 * @property controls - URL-controlled preset, efficiency, ranking detail, and commit callback.
 * @property grokBuildModelPrices - Optional Grok Build model pricing records for availability matching.
 * @property leaderboard - Parsed DeepSWE leaderboard data.
 * @property version - Currently selected benchmark version.
 */
export interface DeepSweDashboardProps {
  controls: DashboardControls;
  grokBuildModelPrices?: readonly GrokBuildModelPrice[];
  leaderboard: DeepSweLeaderboard;
  version: DeepSweVersion;
}

/**
 * Model configurations prepared for the shared configuration filter.
 *
 * @property model - Model identifier.
 * @property rows - Model configurations in reasoning-effort order.
 */
interface ConfigModelGroup {
  model: string;
  rows: DeepSweLeaderboardRow[];
}

const EFFICIENCY_METRIC_OPTIONS = [
  { label: "Cost", value: "cost" },
  { label: "Output tokens", value: "outputTokens" },
  { label: "Agent steps", value: "agentSteps" },
] as const satisfies readonly BenchmarkToggleFilterOption<EfficiencyMetric>[];

/**
 * Groups configurations by model for the shared filter.
 *
 * Model names use natural alphabetical ordering. Reasoning levels retain their
 * semantic order.
 *
 * @param rows - Available leaderboard configurations.
 * @returns Alphabetized model groups.
 */
const groupRowsByModel = (
  rows: readonly DeepSweLeaderboardRow[],
): ConfigModelGroup[] => {
  const rowsByModel = new Map<string, DeepSweLeaderboardRow[]>();

  rows.forEach((row) => {
    const modelRows = rowsByModel.get(row.model) ?? [];

    modelRows.push(row);
    rowsByModel.set(row.model, modelRows);
  });

  return [...rowsByModel.entries()]
    .map(([model, modelRows]) => ({
      model,
      rows: [...modelRows].sort((first, second) => {
        const firstEffort = getReasoningEffort(first);
        const secondEffort = getReasoningEffort(second);

        return (
          getReasoningEffortOrder(firstEffort) -
            getReasoningEffortOrder(secondEffort) ||
          firstEffort.localeCompare(secondEffort)
        );
      }),
    }))
    .sort((first, second) => compareModelNames(first.model, second.model));
};

/**
 * Renders DeepSWE filters, efficiency comparison, and performance ranking.
 * @param props - Benchmark data, optional metadata, and controlled version selection.
 * @returns Dashboard with local configuration edits and cost as the initial chart metric.
 */
export const DeepSweDashboard = ({
  controls,
  grokBuildModelPrices,
  leaderboard,
  version,
}: DeepSweDashboardProps): ReactElement => {
  const [metric, setMetric] = useState<EfficiencyMetric>("cost");
  const rows = leaderboard.rows;
  const configModels = useMemo(
    () =>
      groupRowsByModel(rows).map((group) => ({
        model: group.model,
        rows: group.rows.map((row) => ({
          config: row.config,
          effort: getReasoningEffort(row),
          title: [
            getReasoningEffort(row).toUpperCase(),
            row.mean_cost_usd === null
              ? null
              : `$${row.mean_cost_usd.toFixed(2)}`,
            `${(row.pass_at_1 * 100).toFixed(0)}%`,
          ]
            .filter(Boolean)
            .join(" \u00b7 "),
        })),
      })),
    [rows],
  );

  const [localSelection, setLocalSelection] = useState<{
    cleared?: boolean;
    overrides?: ReadonlyMap<string, boolean>;
  }>({});
  const grokBuildConfigs = useMemo(
    () => getMatchedConfigIds(rows, grokBuildModelPrices),
    [rows, grokBuildModelPrices],
  );
  const { selectedConfigs, hiddenConfigIds, visibleRows } = useMemo(
    () =>
      getBenchmarkConfigurationView(rows, projectDeepSweRow, {
        ...localSelection,
        preset: controls.grok ? grokBuildConfigs : undefined,
        efficient: controls.efficient,
      }),
    [rows, localSelection, controls.grok, controls.efficient, grokBuildConfigs],
  );
  const modified = !!localSelection.cleared || !!localSelection.overrides?.size;
  const waitingForCatalog = controls.grok && grokBuildModelPrices === undefined;
  const hiddenConfigKey = [...hiddenConfigIds].sort().join("|");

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
    rows.filter((row) => row.model === model).map((row) => row.config);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid gap-1.5">
          <span className="text-muted-foreground text-xs font-medium">
            Metric
          </span>
          <BenchmarkToggleFilter
            label="Efficiency metric"
            onChange={setMetric}
            options={EFFICIENCY_METRIC_OPTIONS}
            value={metric}
          />
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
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
            models={configModels}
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
            totalCount={rows.length}
          />
        </div>
      </div>

      {!waitingForCatalog && (
        <DeepSweEfficiencyChart
          availableRows={rows}
          key={`${version}-${metric}-${hiddenConfigKey}`}
          metric={metric}
          onAddConfig={(config) => setVisibility([config], () => true)}
          onAddModel={(model) =>
            setVisibility(getModelConfigs(model), () => true)
          }
          onRemoveConfig={(config) => setVisibility([config], () => false)}
          onRemoveModel={(model) =>
            setVisibility(getModelConfigs(model), () => false)
          }
          rows={visibleRows}
          showAllPointLabels={controls.efficient}
          showModelLines={!controls.efficient}
          version={version}
        />
      )}

      <DeepSwePerformanceRanking
        mode={controls.detail}
        onModeChange={(detail) => controls.onChange({ detail })}
        waitingForCatalog={waitingForCatalog}
        rows={visibleRows}
      />
    </div>
  );
};
