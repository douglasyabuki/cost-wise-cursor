import { useMemo } from "react";

import {
  type EfficiencyChartPoint,
  type EfficiencyChartSeries,
  ModelEfficiencyChart,
} from "@/components/benchmarks/efficiency/model-efficiency-chart";
import type { CostLeaderboardRow } from "@/types-and-constants/cost-leaderboard";
import { calculateAxisTickStep } from "@/utils/chart";
import { formatLeaderboardCost } from "@/utils/cost-leaderboard";
import { getModelColor } from "@/utils/model-colors";
import { getReasoningEffortOrder } from "@/utils/model-efficiency";

type ChartConfig = {
  config: string;
  model: string;
  level: string;
  harness: string | null;
  lineGroup: string;
};
type ChartRow = CostLeaderboardRow & {
  configurationLabel: string;
  lineGroup: string;
};

/** Properties for a benchmark chart whose points represent priced configurations. */
interface CostLeaderboardChartProps {
  id: string;
  name: string;
  scoreLabel: string;
  costLabel: string;
  description: string;
  updatedAt?: string;
  rows: readonly ChartRow[];
  availableConfigs: readonly ChartConfig[];
  onAddConfig: (config: string) => void;
  onAddModel: (model: string) => void;
  onRemoveConfig: (config: string) => void;
  onRemoveModel: (model: string) => void;
}

const tickFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 4,
  minimumFractionDigits: 0,
  style: "currency",
});

const formatTick = (cost: number): string => tickFormatter.format(cost);

const prepareChart = (rows: readonly ChartRow[]) => {
  const pointsByModel = new Map<string, EfficiencyChartPoint[]>();
  let highestCost = 0;
  for (const row of rows) {
    if (row.cost === null || row.cost <= 0) continue;
    highestCost = Math.max(highestCost, row.cost);
    const points = pointsByModel.get(row.model) ?? [];
    points.push({
      config: row.config,
      model: row.model,
      effort: row.effort ?? "",
      configurationLabel: row.configurationLabel,
      lineGroup: row.lineGroup,
      isLabelAnchor: false,
      score: row.score * 100,
      xValue: row.cost,
    });
    pointsByModel.set(row.model, points);
  }

  const series: EfficiencyChartSeries[] = [];
  for (const [model, points] of pointsByModel) {
    const anchor = points.reduce((best, point) =>
      point.score > best.score ? point : best,
    );
    anchor.isLabelAnchor = true;
    points.sort(
      (first, second) =>
        getReasoningEffortOrder(first.effort) -
          getReasoningEffortOrder(second.effort) ||
        first.xValue - second.xValue,
    );
    series.push({ model, color: getModelColor(model), points });
  }

  const maximum = highestCost > 0 ? highestCost * 1.04 : 1;
  const step = calculateAxisTickStep(maximum, 6);
  const ticks = Array.from(
    { length: Math.floor(maximum / step) + 1 },
    (_, index) => index * step,
  );
  return { series, maximum, ticks };
};

/**
 * Plots priced configurations and connects reasoning levels within each model and harness.
 * @param props - Source labels, visible rows, and configuration selection callbacks.
 * @returns The interactive chart, with keyboard focus details and an empty state.
 */
export const CostLeaderboardChart = ({
  id,
  name,
  scoreLabel,
  costLabel,
  description,
  updatedAt,
  rows,
  availableConfigs,
  onAddConfig,
  onAddModel,
  onRemoveConfig,
  onRemoveModel,
}: CostLeaderboardChartProps) => {
  const { series, maximum, ticks } = useMemo(() => prepareChart(rows), [rows]);
  const chartDescription = `${description} Lines connect reasoning levels for the same model and harness.`;

  return (
    <ModelEfficiencyChart
      availableConfigs={availableConfigs}
      chartAriaDescription={chartDescription}
      chartAriaLabel={`${name} ${scoreLabel.toLowerCase()} by ${costLabel.toLowerCase()}`}
      emptyMessage={
        rows.length === 0
          ? "No configurations are selected."
          : "The selected configurations have no reported cost to plot."
      }
      formatXAxisTick={formatTick}
      formatXAxisValue={formatLeaderboardCost}
      heading="Performance versus cost"
      headingId={`${id}-comparison-title`}
      metricDescription={chartDescription}
      onAddConfig={onAddConfig}
      onAddModel={onAddModel}
      onRemoveConfig={onRemoveConfig}
      onRemoveModel={onRemoveModel}
      series={series}
      showAllPointLabels={false}
      showConfigurationDetails
      showModelLines
      updatedAt={updatedAt}
      xAxisLabel={costLabel}
      xAxisMaximum={maximum}
      xAxisTicks={ticks}
      yAxisLabel={scoreLabel}
    />
  );
};
