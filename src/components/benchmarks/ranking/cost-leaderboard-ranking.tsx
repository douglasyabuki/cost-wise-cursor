import { useMemo } from "react";

import { MeasurementValue } from "@/components/benchmarks/measurement-value";
import { ConfigurationLabel } from "@/components/benchmarks/ranking/configuration-label";
import {
  RankingModeToggle,
  SortableHeader,
} from "@/components/benchmarks/ranking/performance-ranking-controls";
import { PerformanceRankingTable } from "@/components/benchmarks/ranking/performance-ranking-table";
import { createPerformanceRankingColumnHelper } from "@/components/benchmarks/ranking/performance-ranking-table-config";
import { ScoreBar } from "@/components/benchmarks/ranking/score-bar";
import type { CostLeaderboardRow } from "@/types-and-constants/cost-leaderboard";
import type { PerformanceRankingMode } from "@/types-and-constants/performance-ranking";
import { formatChartPercentage } from "@/utils/chart";
import { formatLeaderboardCost } from "@/utils/cost-leaderboard";
import { getModelColor } from "@/utils/model-colors";
import {
  getVisibleRankingRows,
  groupRowsByModel,
} from "@/utils/performance-ranking";

type RankingRow = CostLeaderboardRow & { configurationLabel: string };

/**
 * Source labels and data for the shared sortable benchmark ranking.
 * @property mode - Controlled ranking detail.
 * @property onModeChange - Commits a ranking detail change.
 * @property waitingForCatalog - Defers the table until the preset can be matched.
 * @property id - Unique benchmark section prefix.
 * @property rows - Configurations available after dashboard filters.
 * @property scoreLabel - Column header used for the source score.
 * @property costLabel - Column header for USD cost with its denominator.
 * @property sampleLabel - Optional column header for the source's attempt count.
 * @property formatScore - Optional formatter for a fractional score; defaults to a percentage.
 */
interface CostLeaderboardRankingProps {
  mode: PerformanceRankingMode;
  onModeChange: (mode: PerformanceRankingMode) => void;
  waitingForCatalog: boolean;
  id: string;
  rows: readonly RankingRow[];
  scoreLabel: string;
  costLabel: string;
  sampleLabel?: string;
  formatScore?: (score: number) => string;
}

const columnHelper = createPerformanceRankingColumnHelper<RankingRow>();
const formatPercentage = (score: number): string =>
  formatChartPercentage(score * 100);
const compareByScore = (first: RankingRow, second: RankingRow): number =>
  second.score - first.score ||
  first.model.localeCompare(second.model) ||
  first.configurationLabel.localeCompare(second.configurationLabel);

/**
 * Renders a sortable model ranking with Best and All configuration views.
 * @param props - Filtered rows and source-specific score, cost, and attempt labels.
 * @returns A semantic ranking table.
 */
export const CostLeaderboardRanking = ({
  mode,
  onModeChange,
  waitingForCatalog,
  id,
  rows,
  scoreLabel,
  costLabel,
  sampleLabel,
  formatScore = formatPercentage,
}: CostLeaderboardRankingProps) => {
  const groups = useMemo(
    () =>
      groupRowsByModel(
        rows,
        (choices) =>
          choices.reduce((best, row) =>
            compareByScore(row, best) < 0 ? row : best,
          ),
        (first, second) => compareByScore(first.bestRow, second.bestRow),
      ),
    [rows],
  );
  const visibleRows = useMemo(
    () => getVisibleRankingRows(groups, mode, compareByScore),
    [groups, mode],
  );
  const headingId = `${id}-model-ranking-title`;

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("model", {
          header: ({ column }) => (
            <SortableHeader column={column} label="Model" />
          ),
          sortDescFirst: false,
          cell: ({ row }) => (
            <span className="flex items-center gap-2 font-medium">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: getModelColor(row.original.model) }}
              />
              {row.original.model}
            </span>
          ),
        }),
        columnHelper.accessor("configurationLabel", {
          header: ({ column }) => (
            <SortableHeader column={column} label="Harness and effort" />
          ),
          sortDescFirst: false,
          cell: ({ row }) => (
            <ConfigurationLabel
              className="max-w-56"
              effort={row.original.effort}
              harness={row.original.harness}
            />
          ),
        }),
        columnHelper.accessor("score", {
          header: ({ column }) => (
            <SortableHeader column={column} label={scoreLabel} />
          ),
          sortDescFirst: true,
          cell: ({ row }) => (
            <ScoreBar
              model={row.original.model}
              score={row.original.score}
              value={formatScore(row.original.score)}
            />
          ),
        }),
        columnHelper.accessor((row) => row.cost ?? undefined, {
          id: "cost",
          header: ({ column }) => (
            <SortableHeader column={column} compact label={costLabel} />
          ),
          sortDescFirst: false,
          sortUndefined: "last",
          cell: ({ row }) => {
            const { cost, attempts, pricedAttempts } = row.original;
            const note =
              cost !== null &&
              pricedAttempts !== undefined &&
              pricedAttempts !== attempts
                ? `${pricedAttempts} of ${attempts} priced`
                : undefined;
            return (
              <MeasurementValue
                value={
                  cost === null
                    ? "Cost unavailable"
                    : formatLeaderboardCost(cost)
                }
                note={note}
              />
            );
          },
        }),
        ...(sampleLabel
          ? [
              columnHelper.accessor("attempts", {
                header: ({ column }) => (
                  <SortableHeader column={column} compact label={sampleLabel} />
                ),
                sortDescFirst: true,
                sortUndefined: "last",
                cell: ({ row }) => (
                  <span className="block text-right tabular-nums">
                    {row.original.attempts?.toLocaleString("en-US") ?? "—"}
                  </span>
                ),
              }),
            ]
          : []),
      ]),
    [costLabel, formatScore, sampleLabel, scoreLabel],
  );

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3
          className="text-lg leading-tight font-semibold tracking-tight"
          id={headingId}
        >
          Model ranking
        </h3>
        <RankingModeToggle
          allLabel="All configurations"
          label="Ranking detail"
          onChange={onModeChange}
          value={mode}
        />
      </div>
      {!waitingForCatalog && (
        <PerformanceRankingTable
          activeSelectedConfig={null}
          ariaLabelledBy={headingId}
          caption="Benchmark configurations. Activate a column header to change the sort."
          columns={columns}
          data={visibleRows}
          emptyMessage="No configurations are selected."
          getRowId={(row) => row.config}
          mobileLabels={{ cost: costLabel, attempts: sampleLabel }}
          tableClassName="md:min-w-170"
        />
      )}
    </section>
  );
};
