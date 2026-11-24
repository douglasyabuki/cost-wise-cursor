import { defineChart, dot, lineY, text, whenFocused } from "@tanstack/charts";
import { focusGuideX } from "@tanstack/charts/focus/guide";
import { decorative } from "@tanstack/charts/mark/decorative";
import { Chart } from "@tanstack/charts/react";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { type ReactElement, useCallback, useMemo, useState } from "react";

import {
  BenchmarkChangelog,
  type BenchmarkChangelog as BenchmarkChangelogData,
} from "@/components/benchmarks/benchmark-changelog";
import { ModelChartContextMenu } from "@/components/benchmarks/efficiency/model-chart-context-menu";
import {
  createChartPointSvgRenderer,
  formatChartPercentage,
  getMutedChartColor,
  getResponsiveChartLabelFontSize,
} from "@/utils/chart";
import { getModelColor } from "@/utils/model-colors";

/**
 * A normalized point for the shared efficiency chart.
 *
 * @property config - Stable configuration identifier used for focus and context actions.
 * @property model - Model identifier shown in labels and the legend color.
 * @property effort - Reasoning-effort label shown beside the model.
 * @property configurationLabel - Optional harness and effort detail for point inspection.
 * @property lineGroup - Optional key for connecting comparable runs within a model.
 * @property isLabelAnchor - Whether this point is the default label anchor for its model.
 * @property score - Score in percentage points.
 * @property xValue - Normalized x-axis value, such as cost or an efficiency metric.
 */
export interface EfficiencyChartPoint {
  config: string;
  model: string;
  effort: string;
  configurationLabel?: string;
  lineGroup?: string;
  isLabelAnchor: boolean;
  score: number;
  xValue: number;
}

/**
 * A colored model series for the shared efficiency chart.
 *
 * @property model - Model identifier represented by the series.
 * @property color - Model color used by marks and labels.
 * @property points - Ordered configurations represented by the model.
 */
export interface EfficiencyChartSeries {
  model: string;
  color: string;
  points: EfficiencyChartPoint[];
}

/**
 * Properties for the shared interactive score-versus-efficiency chart.
 *
 * @property availableConfigs - All configurations that context actions may add.
 * @property changelog - Optional benchmark changelog shown beside the heading.
 * @property updatedAt - Optional benchmark update timestamp override.
 * @property chartAriaDescription - Screen-reader description of the chart's meaning.
 * @property chartAriaLabel - Accessible name for the chart.
 * @property emptyMessage - Message shown when no series can be plotted.
 * @property formatXAxisTick - Formats compact x-axis tick labels.
 * @property formatXAxisValue - Formats detailed x-axis values for focus announcements.
 * @property heading - Visible chart heading.
 * @property headingId - ID referenced by the chart section's `aria-labelledby`.
 * @property metricDescription - Visible explanation of the selected metric.
 * @property onAddConfig - Adds one configuration to the selection.
 * @property onAddModel - Adds all configurations for one model.
 * @property onRemoveConfig - Removes one configuration from the selection.
 * @property onRemoveModel - Removes all configurations for one model.
 * @property series - Prepared model series to render.
 * @property showAllPointLabels - Whether every visible point receives labels.
 * @property showConfigurationDetails - Whether focused points show their configuration details; defaults to false.
 * @property showModelLines - Whether configurations are connected by model lines.
 * @property xAxisLabel - Visible x-axis label.
 * @property xAxisMaximum - Maximum x-axis domain value.
 * @property xAxisTicks - Values used for x-axis ticks.
 * @property yAxisLabel - Visible y-axis label.
 */
interface ModelEfficiencyChartProps {
  availableConfigs: readonly {
    config: string;
    level: string;
    model: string;
    harness?: string | null;
    lineGroup?: string;
  }[];
  changelog?: BenchmarkChangelogData;
  updatedAt?: string | null;
  chartAriaDescription: string;
  chartAriaLabel: string;
  emptyMessage: string;
  formatXAxisTick: (value: number) => string;
  formatXAxisValue: (value: number) => string;
  heading: string;
  headingId: string;
  metricDescription: string;
  onAddConfig: (config: string) => void;
  onAddModel: (model: string) => void;
  onRemoveConfig: (config: string) => void;
  onRemoveModel: (model: string) => void;
  series: readonly EfficiencyChartSeries[];
  showAllPointLabels: boolean;
  showConfigurationDetails?: boolean;
  showModelLines: boolean;
  xAxisLabel: string;
  xAxisMaximum: number;
  xAxisTicks: readonly number[];
  yAxisLabel: string;
}

const SCORE_AXIS_MINIMUM_MAX = 80;
const SCORE_TICK_STEP = 10;

const getLineGroup = (point: EfficiencyChartPoint): string =>
  point.lineGroup ?? point.model;

const getScoreMaximum = (series: readonly EfficiencyChartSeries[]): number => {
  const highestScore = Math.max(
    0,
    ...series.flatMap((item) => item.points.map((point) => point.score)),
  );
  return Math.min(
    100,
    Math.max(
      SCORE_AXIS_MINIMUM_MAX,
      Math.ceil(highestScore / SCORE_TICK_STEP) * SCORE_TICK_STEP,
    ),
  );
};

const createScoreTicks = (maximum: number): number[] =>
  Array.from(
    { length: maximum / SCORE_TICK_STEP + 1 },
    (_, index) => index * SCORE_TICK_STEP,
  );

/**
 * Renders the shared interactive score-versus-efficiency chart.
 *
 * @param props - Prepared series, axis formatting, metadata, and chart actions.
 * @returns An accessible, keyboard-navigable efficiency comparison chart.
 */
export const ModelEfficiencyChart = ({
  availableConfigs,
  changelog,
  updatedAt,
  chartAriaDescription,
  chartAriaLabel,
  emptyMessage,
  formatXAxisTick,
  formatXAxisValue,
  heading,
  headingId,
  metricDescription,
  onAddConfig,
  onAddModel,
  onRemoveConfig,
  onRemoveModel,
  series,
  showAllPointLabels,
  showConfigurationDetails = false,
  showModelLines,
  xAxisLabel,
  xAxisMaximum,
  xAxisTicks,
  yAxisLabel,
}: ModelEfficiencyChartProps): ReactElement => {
  const [activePoint, setActivePoint] = useState<EfficiencyChartPoint | null>(
    null,
  );
  const activeModel = activePoint?.model ?? null;
  const handleFocusChange = useCallback(
    (point: { datum: EfficiencyChartPoint } | null): void => {
      setActivePoint(point?.datum ?? null);
    },
    [],
  );
  const renderSvg = useMemo(
    () =>
      createChartPointSvgRenderer<EfficiencyChartPoint>(
        (point) =>
          `${point.model} · ${point.configurationLabel ?? `${point.effort} effort`} · ${formatChartPercentage(point.score)} score · ${formatXAxisValue(point.xValue)}`,
        (point) => ({
          config: point.config,
          level: point.configurationLabel ?? point.effort,
          model: point.model,
        }),
      ),
    [formatXAxisValue],
  );
  const definition = useMemo(() => {
    const points = series.flatMap((item) => item.points);
    const labelPoints = points.filter(
      (point) => showAllPointLabels || point.isLabelAnchor,
    );
    const scoreMaximum = getScoreMaximum(series);
    const scoreTicks = createScoreTicks(scoreMaximum);
    const hoveredLevelPoints = points.filter(
      (point) => !showAllPointLabels && !point.isLabelAnchor,
    );
    const interactionMark = showModelLines
      ? lineY(points, {
          id: "configurations",
          x: "xValue",
          y: "score",
          z: getLineGroup,
          color: "model",
          key: "config",
          points: true,
          strokeWidth: 2.5,
        })
      : dot(points, {
          id: "configurations",
          x: "xValue",
          y: "score",
          z: getLineGroup,
          color: "model",
          key: "config",
          r: 4,
          states: [
            {
              when: { focus: "primary" },
              style: { r: 6, stroke: "var(--background)", strokeWidth: 2 },
            },
          ],
        });
    const focusedInteractionMark = whenFocused(
      showModelLines
        ? lineY(points, {
            id: "focused-configurations",
            x: "xValue",
            y: "score",
            z: getLineGroup,
            color: "model",
            key: "config",
            points: true,
            strokeWidth: 2.5,
          })
        : dot(points, {
            id: "focused-configurations",
            x: "xValue",
            y: "score",
            z: getLineGroup,
            color: "model",
            key: "config",
            r: 4,
          }),
      { match: "series" },
    );
    const hoveredLevelLabel =
      hoveredLevelPoints.length > 0
        ? whenFocused(
            text(hoveredLevelPoints, {
              id: "hovered-effort-label",
              x: "xValue",
              y: "score",
              z: getLineGroup,
              text: (point) => point.effort.toUpperCase(),
              color: "model",
              key: (point) => `${point.config}-hovered-effort`,
              anchor: "start",
              dx: 11,
              dy: 4,
              fontSize: 10,
              fontWeight: 500,
            }),
            { match: "primary" },
          )
        : null;
    const projection = focusGuideX(points, {
      id: "active-configuration-guide",
      x: "xValue",
      y: "score",
      z: getLineGroup,
      key: "config",
      xRule: {
        stroke: (point) => getModelColor(point.model),
        strokeDasharray: "4 4",
        strokeOpacity: 0.8,
      },
      yRule: {
        stroke: (point) => getModelColor(point.model),
        strokeDasharray: "4 4",
        strokeOpacity: 0.8,
      },
      xLabel: {
        format: (_value, { point }) => formatXAxisValue(point.datum.xValue),
        background: "transparent",
        color: (point) => getModelColor(point.model),
        paddingX: 0,
        paddingY: 0,
        stroke: "transparent",
        fontSize: 12,
        fontWeight: 600,
      },
      yLabel: {
        format: (_value, { point }) => formatChartPercentage(point.datum.score),
        side: "start",
        background: "transparent",
        color: (point) => getModelColor(point.model),
        paddingX: 0,
        paddingY: 0,
        stroke: "transparent",
        fontSize: 12,
        fontWeight: 600,
      },
    });

    return defineChart({
      focus: "nearest",
      keyboard: true,
      svgAnimation: {
        duration: 150,
        easing: "ease-out",
        respectReducedMotion: true,
      },
      chart: ({ width }) => ({
        marks: [
          interactionMark,
          decorative(
            text(labelPoints, {
              id: "model-labels",
              x: "xValue",
              y: "score",
              z: getLineGroup,
              text: "model",
              color: "model",
              key: (point) => `${point.config}-model`,
              dy: -18,
              fontSize: getResponsiveChartLabelFontSize(width, 8, 12),
              fontWeight: 600,
            }),
          ),
          decorative(
            text(labelPoints, {
              id: "effort-labels",
              x: "xValue",
              y: "score",
              z: getLineGroup,
              text: (point) => point.effort.toUpperCase(),
              color: "model",
              key: (point) => `${point.config}-effort`,
              dy: -7,
              fontSize: getResponsiveChartLabelFontSize(width, 6, 9),
            }),
          ),
          focusedInteractionMark,
          whenFocused(
            text(labelPoints, {
              id: "focused-model-labels",
              x: "xValue",
              y: "score",
              z: getLineGroup,
              text: "model",
              color: "model",
              key: (point) => `${point.config}-focused-model`,
              dy: -18,
              fontSize: getResponsiveChartLabelFontSize(width, 8, 12),
              fontWeight: 600,
            }),
            { match: "series" },
          ),
          whenFocused(
            text(labelPoints, {
              id: "focused-effort-labels",
              x: "xValue",
              y: "score",
              z: getLineGroup,
              text: (point) => point.effort.toUpperCase(),
              color: "model",
              key: (point) => `${point.config}-focused-effort`,
              dy: -7,
              fontSize: getResponsiveChartLabelFontSize(width, 6, 9),
            }),
            { match: "series" },
          ),
          ...(hoveredLevelLabel === null ? [] : [hoveredLevelLabel]),
          projection,
        ],
        scales: {
          x: {
            scale: scaleLinear().domain([0, xAxisMaximum]),
            reverse: true,
            grid: true,
            axis: {
              line: false,
              ticks: {
                values:
                  width < 560
                    ? xAxisTicks.filter((_, index) => index % 2 === 0)
                    : xAxisTicks,
                format: formatXAxisTick,
              },
              label: xAxisLabel,
            },
          },
          y: {
            scale: scaleLinear().domain([0, scoreMaximum]),
            grid: true,
            axis: {
              line: false,
              ticks: {
                values: scoreTicks,
                format: (value) => `${value}%`,
              },
              label: yAxisLabel,
            },
          },
        },
        color: {
          domain: series.map((item) => item.model),
          range: series.map((item) =>
            activeModel !== null && activeModel !== item.model
              ? getMutedChartColor(item.color)
              : item.color,
          ),
        },
        theme: {
          foreground: "var(--muted-foreground)",
          muted: "var(--muted-foreground)",
        },
        margin: { top: 56, right: 76, bottom: 52, left: 56 },
      }),
    });
  }, [
    activeModel,
    formatXAxisTick,
    formatXAxisValue,
    series,
    showAllPointLabels,
    showModelLines,
    xAxisLabel,
    xAxisMaximum,
    xAxisTicks,
    yAxisLabel,
  ]);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3
            className="text-lg leading-tight font-semibold tracking-tight"
            id={headingId}
          >
            {heading}
          </h3>
          <p className="text-muted-foreground mt-1 max-w-2xl text-sm leading-6">
            {metricDescription}
          </p>
        </div>
        <BenchmarkChangelog changelog={changelog} updatedAt={updatedAt} />
      </div>

      <div className="bg-card relative min-w-0 overflow-hidden rounded-md border">
        {showConfigurationDetails ? (
          <div className="text-muted-foreground pointer-events-none absolute inset-x-4 top-3 z-10 flex items-start justify-between gap-4 text-xs">
            <div role="status">
              {activePoint &&
                `${activePoint.model} · ${activePoint.configurationLabel} · ${formatChartPercentage(activePoint.score)} · ${formatXAxisValue(activePoint.xValue)}`}
            </div>
            <span className="hidden shrink-0 italic sm:inline">
              lower cost →
            </span>
          </div>
        ) : (
          <div className="text-muted-foreground pointer-events-none absolute top-4 right-5 z-10 text-xs italic">
            most efficient ←
          </div>
        )}
        {series.length === 0 ? (
          <div className="text-muted-foreground flex h-110 items-center justify-center px-6 text-center text-sm">
            {emptyMessage}
          </div>
        ) : (
          <ModelChartContextMenu
            availableConfigs={availableConfigs}
            onAddConfig={onAddConfig}
            onAddModel={onAddModel}
            onRemoveConfig={onRemoveConfig}
            onRemoveModel={onRemoveModel}
            showConfigurationDetails={showConfigurationDetails}
          >
            <Chart
              ariaDescription={chartAriaDescription}
              ariaLabel={chartAriaLabel}
              className="w-full **:data-ts-focus-layer:pointer-events-none [&_path]:pointer-events-none [&_text]:pointer-events-none"
              definition={definition}
              height={680}
              initialWidth={960}
              onFocusChange={handleFocusChange}
              renderSvg={renderSvg}
            />
          </ModelChartContextMenu>
        )}
      </div>
    </section>
  );
};
