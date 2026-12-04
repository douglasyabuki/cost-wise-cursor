import { type ReactElement, useCallback, useMemo, useState } from "react";

import { MeasurementValue } from "@/components/benchmarks/measurement-value";
import { EffortBadge } from "@/components/benchmarks/ranking/configuration-label";
import {
  RankingModeToggle,
  SortableHeader,
} from "@/components/benchmarks/ranking/performance-ranking-controls";
import { PerformanceRankingTable } from "@/components/benchmarks/ranking/performance-ranking-table";
import { createPerformanceRankingColumnHelper } from "@/components/benchmarks/ranking/performance-ranking-table-config";
import { ScoreBar } from "@/components/benchmarks/ranking/score-bar";
import { Button } from "@/components/ui/button";
import { benchmarkSources } from "@/types-and-constants/benchmark-sources";
import type { FrontierCodeLeaderboardRow } from "@/types-and-constants/frontier-code";
import type { PerformanceRankingMode } from "@/types-and-constants/performance-ranking";
import {
  compareFrontierCodeModelNames,
  formatFrontierCodeCost,
  formatFrontierCodeCostEfficiency,
  formatFrontierCodePassRate,
  formatFrontierCodeScore,
  getFrontierCodeCostEfficiency,
  getFrontierCodeReasoningEffortOrder,
} from "@/utils/frontier-code";
import { getModelColor } from "@/utils/model-colors";
import {
  getVisibleRankingRows,
  groupRowsByModel,
} from "@/utils/performance-ranking";

const FRONTIER_CODE_MOBILE_LABELS = {
  cost: benchmarkSources["frontier-code"].costLabel,
  passRate: "Pass rate",
  efficiency: "Cost efficiency",
  flagged: "Flagged",
};

const columnHelper =
  createPerformanceRankingColumnHelper<FrontierCodeLeaderboardRow>();

/** Groups FrontierCode rows by their highest-scoring configuration. */
const getBestScoreRow = (
  rows: readonly FrontierCodeLeaderboardRow[],
): FrontierCodeLeaderboardRow =>
  rows.reduce((bestRow, row) =>
    row.score > bestRow.score ||
    (row.score === bestRow.score &&
      getFrontierCodeReasoningEffortOrder(row.reasoning_effort) >
        getFrontierCodeReasoningEffortOrder(bestRow.reasoning_effort))
      ? row
      : bestRow,
  );

/** Orders FrontierCode configurations by score and stable tie-breakers. */
const compareByScore = (
  first: FrontierCodeLeaderboardRow,
  second: FrontierCodeLeaderboardRow,
): number =>
  second.score - first.score ||
  compareFrontierCodeModelNames(first.model, second.model) ||
  getFrontierCodeReasoningEffortOrder(second.reasoning_effort) -
    getFrontierCodeReasoningEffortOrder(first.reasoning_effort);

/** Orders model groups by their best FrontierCode score. */
const compareGroupsByScore = (
  first: { bestRow: FrontierCodeLeaderboardRow; model: string },
  second: { bestRow: FrontierCodeLeaderboardRow; model: string },
): number =>
  second.bestRow.score - first.bestRow.score ||
  compareFrontierCodeModelNames(first.model, second.model);

/**
 * Properties for the FrontierCode performance ranking.
 *
 * @property mode - Controlled ranking detail.
 * @property onModeChange - Commits a ranking detail change.
 * @property waitingForCatalog - Defers the table until the preset can be matched.
 * @property rows - Filtered FrontierCode configurations to display.
 * @property onConfigSelect - Optional callback when a configuration is selected or cleared.
 */
interface FrontierCodePerformanceRankingProps {
  mode: PerformanceRankingMode;
  onModeChange: (mode: PerformanceRankingMode) => void;
  waitingForCatalog: boolean;
  rows: readonly FrontierCodeLeaderboardRow[];
  onConfigSelect?: (config: string | null) => void;
}

/**
 * Renders the FrontierCode performance ranking as a sortable semantic table.
 *
 * @param props - Filtered rows and optional configuration-selection callback.
 * @returns Interactive FrontierCode ranking table.
 */
export const FrontierCodePerformanceRanking = ({
  mode,
  onModeChange,
  waitingForCatalog,
  onConfigSelect,
  rows,
}: FrontierCodePerformanceRankingProps): ReactElement => {
  const modelGroups = useMemo(
    () => groupRowsByModel(rows, getBestScoreRow, compareGroupsByScore),
    [rows],
  );
  const [selectedConfig, setSelectedConfig] = useState<string | null>(null);
  const visibleRows = useMemo(
    () => getVisibleRankingRows(modelGroups, mode, compareByScore),
    [modelGroups, mode],
  );
  const activeSelectedConfig =
    selectedConfig !== null &&
    visibleRows.some((row) => row.config === selectedConfig)
      ? selectedConfig
      : null;

  const handleConfigSelect = useCallback(
    (config: string): void => {
      const nextConfig = activeSelectedConfig === config ? null : config;
      setSelectedConfig(nextConfig);
      onConfigSelect?.(nextConfig);
    },
    [activeSelectedConfig, onConfigSelect],
  );

  const handleRankingModeChange = (mode: PerformanceRankingMode): void => {
    onModeChange(mode);
    setSelectedConfig(null);
    onConfigSelect?.(null);
  };

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("model", {
          header: ({ column }) => (
            <SortableHeader column={column} label="Model" />
          ),
          sortDescFirst: false,
          sortFn: (first, second) =>
            compareFrontierCodeModelNames(
              first.original.model,
              second.original.model,
            ) ||
            getFrontierCodeReasoningEffortOrder(
              first.original.reasoning_effort,
            ) -
              getFrontierCodeReasoningEffortOrder(
                second.original.reasoning_effort,
              ),
          cell: ({ row }) => {
            const item = row.original;
            return (
              <Button
                aria-label={`Select ${item.model}, ${item.reasoning_effort} effort`}
                aria-pressed={activeSelectedConfig === item.config}
                className="h-auto max-w-64 justify-start px-2 py-1 text-left"
                onClick={() => handleConfigSelect(item.config)}
                title={`${item.model} · ${item.reasoning_effort}`}
                type="button"
                variant="ghost"
              >
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: getModelColor(item.model) }}
                />
                <span className="truncate font-medium">{item.model}</span>
                <EffortBadge effort={item.reasoning_effort} />
              </Button>
            );
          },
        }),
        columnHelper.accessor("harness", {
          header: ({ column }) => (
            <SortableHeader column={column} label="Harness" />
          ),
          sortDescFirst: false,
          cell: ({ row }) => (
            <span className="block max-w-40 truncate">
              {row.original.harness}
            </span>
          ),
        }),
        columnHelper.accessor("score", {
          header: ({ column }) => (
            <SortableHeader
              column={column}
              label={benchmarkSources["frontier-code"].scoreLabel}
            />
          ),
          sortDescFirst: true,
          cell: ({ row }) => (
            <ScoreBar
              model={row.original.model}
              score={row.original.score}
              value={formatFrontierCodeScore(row.original.score)}
            />
          ),
        }),
        columnHelper.accessor(
          (row) =>
            row.cost !== null && Number.isFinite(row.cost)
              ? row.cost
              : undefined,
          {
            id: "cost",
            header: ({ column }) => (
              <SortableHeader
                column={column}
                compact
                label={benchmarkSources["frontier-code"].costLabel}
              />
            ),
            sortDescFirst: true,
            sortUndefined: "last",
            cell: ({ row }) => (
              <MeasurementValue
                value={
                  row.original.cost === null
                    ? "Cost unavailable"
                    : formatFrontierCodeCost(row.original.cost)
                }
              />
            ),
          },
        ),
        columnHelper.accessor("pass_rate", {
          id: "passRate",
          header: ({ column }) => (
            <SortableHeader column={column} compact label="Pass rate" />
          ),
          sortDescFirst: true,
          cell: ({ row }) => (
            <span className="block text-right tabular-nums">
              {formatFrontierCodePassRate(row.original.pass_rate)}
            </span>
          ),
        }),
        columnHelper.accessor(
          (row) => getFrontierCodeCostEfficiency(row) ?? undefined,
          {
            id: "efficiency",
            header: ({ column }) => (
              <SortableHeader column={column} compact label="Cost efficiency" />
            ),
            sortDescFirst: true,
            sortUndefined: "last",
            cell: ({ row }) => (
              <span className="block text-right tabular-nums">
                {formatFrontierCodeCostEfficiency(
                  getFrontierCodeCostEfficiency(row.original),
                )}
              </span>
            ),
          },
        ),
        columnHelper.accessor(
          (row) =>
            row.flagged_rate !== null && Number.isFinite(row.flagged_rate)
              ? row.flagged_rate
              : undefined,
          {
            id: "flagged",
            header: ({ column }) => (
              <SortableHeader column={column} compact label="Flagged" />
            ),
            sortDescFirst: true,
            sortUndefined: "last",
            cell: ({ row }) => (
              <span className="block text-right tabular-nums">
                {row.original.flagged_rate === null
                  ? "—"
                  : formatFrontierCodePassRate(row.original.flagged_rate)}
              </span>
            ),
          },
        ),
      ]),
    [activeSelectedConfig, handleConfigSelect],
  );

  return (
    <section
      aria-labelledby="frontier-code-model-ranking-title"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3
          className="text-lg leading-tight font-semibold tracking-tight"
          id="frontier-code-model-ranking-title"
        >
          Model ranking
        </h3>
        <RankingModeToggle
          allLabel="All configurations"
          label="Ranking detail"
          onChange={handleRankingModeChange}
          value={mode}
        />
      </div>

      {!waitingForCatalog && (
        <PerformanceRankingTable
          activeSelectedConfig={activeSelectedConfig}
          ariaLabelledBy="frontier-code-model-ranking-title"
          caption="FrontierCode configurations. Activate a column header to change the sort."
          columns={columns}
          data={visibleRows}
          emptyMessage="No configurations are selected."
          getRowId={(row) => row.config}
          mobileLabels={FRONTIER_CODE_MOBILE_LABELS}
          tableClassName="md:min-w-200"
        />
      )}
    </section>
  );
};
