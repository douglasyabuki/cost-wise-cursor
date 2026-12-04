import { type ReactElement, useMemo, useState } from "react";

import { ModelConfigurationFilter } from "@/components/benchmarks/filters/model-configuration-filter";
import { ModelEfficiencyToggle } from "@/components/benchmarks/filters/model-efficiency-toggle";
import { FrontierCodeEfficiencyChart } from "@/components/benchmarks/frontier-code/frontier-code-efficiency-chart";
import { FrontierCodePerformanceRanking } from "@/components/benchmarks/frontier-code/frontier-code-performance-ranking";
import type { DashboardControls } from "@/types-and-constants/dashboard-controls";
import type {
  FrontierCodeLeaderboardRow,
  FrontierCodeSubset,
  FrontierCodeVersion,
  FrontierCodeVersionData,
} from "@/types-and-constants/frontier-code";
import type { GrokBuildModelPrice } from "@/types-and-constants/grok-build";
import {
  getBenchmarkConfigurationView,
  getMatchedConfigIds,
  projectFrontierCodeRow,
} from "@/utils/benchmark-selection";
import {
  compareFrontierCodeModelNames,
  getFrontierCodeReasoningEffortOrder,
  getFrontierCodeRows,
} from "@/utils/frontier-code";

/**
 * FrontierCode data and shareable controls with optional Grok Build pricing.
 *
 * @property controls - URL-controlled preset, efficiency, ranking detail, and commit callback.
 * @property grokBuildModelPrices - Optional Grok Build model pricing records for availability matching.
 * @property leaderboard - Parsed FrontierCode leaderboard data.
 * @property version - Currently selected benchmark version.
 * @property subset - Preferred task subset, with Main used when it is unavailable.
 */
export interface FrontierCodeDashboardProps {
  controls: DashboardControls;
  grokBuildModelPrices?: readonly GrokBuildModelPrice[];
  leaderboard: FrontierCodeVersionData;
  version: FrontierCodeVersion;
  subset: FrontierCodeSubset;
}

/**
 * Model configurations prepared for the shared configuration filter.
 *
 * @property model - Model identifier.
 * @property rows - Model configurations in reasoning-effort order.
 */
interface ConfigModelGroup {
  model: string;
  rows: FrontierCodeLeaderboardRow[];
}

/**
 * Groups FrontierCode configurations by model for the shared filter.
 *
 * @param rows - Available configurations.
 * @returns Alphabetized model groups with semantic effort ordering.
 */
const groupRowsByModel = (
  rows: readonly FrontierCodeLeaderboardRow[],
): ConfigModelGroup[] => {
  const rowsByModel = new Map<string, FrontierCodeLeaderboardRow[]>();

  rows.forEach((row) => {
    const modelRows = rowsByModel.get(row.model) ?? [];
    modelRows.push(row);
    rowsByModel.set(row.model, modelRows);
  });

  return [...rowsByModel.entries()]
    .map(([model, modelRows]) => ({
      model,
      rows: [...modelRows].sort(
        (first, second) =>
          getFrontierCodeReasoningEffortOrder(first.reasoning_effort) -
            getFrontierCodeReasoningEffortOrder(second.reasoning_effort) ||
          first.reasoning_effort.localeCompare(second.reasoning_effort),
      ),
    }))
    .sort((first, second) =>
      compareFrontierCodeModelNames(first.model, second.model),
    );
};

/**
 * Renders the FrontierCode dashboard for a selected version and subset.
 *
 * The chart and ranking share the same filtered rows.
 *
 * @param props - FrontierCode data, controls, and Grok Build pricing records.
 * @returns FrontierCode controls and visualizations.
 */
export const FrontierCodeDashboard = ({
  controls,
  grokBuildModelPrices,
  leaderboard,
  subset,
  version,
}: FrontierCodeDashboardProps): ReactElement => {
  const rows = useMemo(
    () => getFrontierCodeRows(leaderboard, subset),
    [leaderboard, subset],
  );
  const configModels = useMemo(
    () =>
      groupRowsByModel(rows).map((group) => ({
        model: group.model,
        rows: group.rows.map((row) => ({
          config: row.config,
          effort: row.reasoning_effort,
          title: `${row.reasoning_effort.toUpperCase()} \u00b7 score ${(row.score * 100).toFixed(1)}% \u00b7 pass rate ${(row.pass_rate * 100).toFixed(1)}%`,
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
      getBenchmarkConfigurationView(rows, projectFrontierCodeRow, {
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

      {!waitingForCatalog && (
        <FrontierCodeEfficiencyChart
          availableRows={rows}
          key={`${version}-${subset}-comparison-${hiddenConfigKey}`}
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
        />
      )}
      <FrontierCodePerformanceRanking
        mode={controls.detail}
        onModeChange={(detail) => controls.onChange({ detail })}
        waitingForCatalog={waitingForCatalog}
        rows={visibleRows}
      />
    </div>
  );
};
