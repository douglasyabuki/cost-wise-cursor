import type { PerformanceRankingMode } from "@/types-and-constants/performance-ranking";

type PerformanceRankingRow = { config: string; model: string };
type PerformanceRankingModelGroup<TRow extends PerformanceRankingRow> = {
  model: string;
  rows: readonly TRow[];
  bestRow: TRow;
};

/**
 * Groups ranking rows by model and orders the groups without mutating the input.
 * @param rows - Available benchmark configurations.
 * @param getBestRow - Selects one representative from each nonempty model group.
 * @param compareGroups - Comparator for ordering model groups.
 * @returns Model groups containing their original rows and selected representative.
 */
export const groupRowsByModel = <TRow extends PerformanceRankingRow>(
  rows: readonly TRow[],
  getBestRow: (rows: readonly TRow[]) => TRow,
  compareGroups: (
    first: PerformanceRankingModelGroup<TRow>,
    second: PerformanceRankingModelGroup<TRow>,
  ) => number,
): PerformanceRankingModelGroup<TRow>[] => {
  const rowsByModel = new Map<string, TRow[]>();

  rows.forEach((row) => {
    const modelRows = rowsByModel.get(row.model) ?? [];
    modelRows.push(row);
    rowsByModel.set(row.model, modelRows);
  });

  return [...rowsByModel.entries()]
    .map(([model, modelRows]) => ({
      model,
      rows: modelRows,
      bestRow: getBestRow(modelRows),
    }))
    .sort(compareGroups);
};

/**
 * Selects representative or all configurations and sorts a new array.
 * @param groups - Prepared model groups.
 * @param mode - Whether to show each model's best configuration or all configurations.
 * @param compareRows - Comparator for the displayed configurations.
 * @returns Ordered visible rows, preserving the input groups.
 */
export const getVisibleRankingRows = <TRow extends PerformanceRankingRow>(
  groups: readonly PerformanceRankingModelGroup<TRow>[],
  mode: PerformanceRankingMode,
  compareRows: (first: TRow, second: TRow) => number,
): TRow[] =>
  groups
    .flatMap((group) => (mode === "best" ? [group.bestRow] : group.rows))
    .sort(compareRows);
