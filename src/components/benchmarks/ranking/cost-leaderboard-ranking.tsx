import { useMemo, useState } from "react";

import {
  RankingModeToggle,
  SortableHeader,
} from "@/components/benchmarks/ranking/performance-ranking-controls";
import { PerformanceRankingTable } from "@/components/benchmarks/ranking/performance-ranking-table";
import { createPerformanceRankingColumnHelper } from "@/components/benchmarks/ranking/performance-ranking-table-config";
import { ScoreBar } from "@/components/benchmarks/ranking/score-bar";
import type { CostLeaderboardRow } from "@/types-and-constants/cost-leaderboard";
import type { PerformanceRankingMode } from "@/types-and-constants/performance-ranking";
import { formatChartPercentage, getScoreAxisPosition } from "@/utils/chart";
import { formatLeaderboardCost } from "@/utils/cost-leaderboard";
import { getModelColor } from "@/utils/model-colors";
import {
  createScoreTicks,
  getScoreAxisMaximum,
  getVisibleRankingRows,
  groupRowsByModel,
} from "@/utils/performance-ranking";

type RankingRow = CostLeaderboardRow & { configurationLabel: string };

/**
 * Source labels and data for the shared sortable benchmark ranking.
 * @property id - Unique benchmark section prefix.
 * @property rows - Configurations available after dashboard filters.
 * @property scoreLabel - Column header used for the source score.
 * @property costLabel - Column header for USD cost with its denominator.
 * @property sampleLabel - Optional column header for the source's attempt count.
 * @property formatScore - Optional formatter for a fractional score; defaults to a percentage.
 */
interface CostLeaderboardRankingProps {
  id: string;
  rows: readonly RankingRow[];
  scoreLabel: string;
  costLabel: string;
  sampleLabel?: string;
  formatScore?: (score: number) => string;
}

const columnHelper = createPerformanceRankingColumnHelper<RankingRow>();
const scoreValueWidth = "w-20";
const formatPercentage = (score: number): string =>
  formatChartPercentage(score * 100);
const compareByScore = (first: RankingRow, second: RankingRow): number =>
  second.score - first.score ||
  first.model.localeCompare(second.model) ||
  first.configurationLabel.localeCompare(second.configurationLabel);

/**
 * Renders a sortable model ranking with Best and All configuration views.
 * @param props - Filtered rows and source-specific score, cost, and attempt labels.
 * @returns A semantic ranking table. Best per model is selected initially.
 */
export const CostLeaderboardRanking = ({
  id,
  rows,
  scoreLabel,
  costLabel,
  sampleLabel,
  formatScore = formatPercentage,
}: CostLeaderboardRankingProps) => {
  const [mode, setMode] = useState<PerformanceRankingMode>("best");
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
  const maximum = getScoreAxisMaximum(visibleRows, (row) => row.score);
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
        columnHelper.accessor("score", {
          header: ({ column }) => (
            <SortableHeader column={column} label={scoreLabel} />
          ),
          sortDescFirst: true,
          cell: ({ row }) => (
            <div className="flex min-w-64 items-center gap-3">
              <ScoreBar
                color={getModelColor(row.original.model)}
                scorePosition={getScoreAxisPosition(
                  row.original.score,
                  maximum,
                )}
              />
              <span className="w-20 text-right font-medium tabular-nums">
                {formatScore(row.original.score)}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.cost ?? undefined, {
          id: "cost",
          header: ({ column }) => (
            <SortableHeader align="right" column={column} label={costLabel} />
          ),
          sortDescFirst: false,
          sortUndefined: "last",
          cell: ({ row }) => {
            const { cost, attempts, pricedAttempts } = row.original;
            return (
              <div className="text-right tabular-nums">
                {cost === null ? "—" : formatLeaderboardCost(cost)}
                {cost !== null &&
                  pricedAttempts !== undefined &&
                  pricedAttempts !== attempts && (
                    <span className="text-muted-foreground block text-xs">
                      {pricedAttempts} of {attempts} priced
                    </span>
                  )}
              </div>
            );
          },
        }),
        columnHelper.accessor("configurationLabel", {
          header: ({ column }) => (
            <SortableHeader column={column} label="Harness and effort" />
          ),
          sortDescFirst: false,
        }),
        ...(sampleLabel
          ? [
              columnHelper.accessor("attempts", {
                header: ({ column }) => (
                  <SortableHeader
                    align="right"
                    column={column}
                    label={sampleLabel}
                  />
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
    [costLabel, formatScore, maximum, sampleLabel, scoreLabel],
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
          onChange={setMode}
          value={mode}
        />
      </div>
      <PerformanceRankingTable
        activeSelectedConfig={null}
        ariaLabelledBy={headingId}
        caption="Benchmark configurations. Activate a column header to change the sort."
        columns={columns}
        data={visibleRows}
        emptyMessage="No configurations are selected."
        getRowId={(row) => row.config}
        scoreAxisMaximum={maximum}
        scoreTicks={createScoreTicks(maximum)}
        scoreValueWidthClassName={scoreValueWidth}
        tableClassName="min-w-200"
      />
    </section>
  );
};
