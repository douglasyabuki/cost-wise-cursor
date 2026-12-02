import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { type ReactElement } from "react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { PerformanceRankingMode } from "@/types-and-constants/performance-ranking";

/** Shared Best/All options for performance-ranking tables. */
const PERFORMANCE_RANKING_MODE_OPTIONS = [
  { label: "Best", value: "best" },
  { label: "All effort levels", value: "all" },
] as const satisfies readonly {
  label: string;
  value: PerformanceRankingMode;
}[];

/**
 * Properties for the shared Best/All ranking-detail toggle.
 *
 * @property label - Accessible label for the toggle group.
 * @property value - Current Best/All mode.
 * @property onChange - Called when the user chooses another mode.
 * @property allLabel - Label for the All mode; defaults to "All effort levels".
 */
interface RankingModeToggleProps {
  label: string;
  value: PerformanceRankingMode;
  onChange: (value: PerformanceRankingMode) => void;
  allLabel?: string;
}

/**
 * Renders the shared Best/All ranking-detail control.
 *
 * @param props - Accessible label, current mode, and change callback.
 * @returns A keyboard-accessible single-select toggle group.
 */
export const RankingModeToggle = ({
  allLabel = "All effort levels",
  label,
  onChange,
  value,
}: RankingModeToggleProps): ReactElement => (
  <ToggleGroup
    aria-label={label}
    className="bg-background"
    onValueChange={(values) => {
      const [nextValue] = values;
      if (nextValue !== undefined)
        onChange(nextValue as PerformanceRankingMode);
    }}
    size="sm"
    spacing={0}
    value={[value]}
    variant="outline"
  >
    {PERFORMANCE_RANKING_MODE_OPTIONS.map((option) => {
      const optionLabel = option.value === "all" ? allLabel : option.label;
      return (
        <ToggleGroupItem
          aria-label={optionLabel}
          className="min-w-10"
          key={option.value}
          value={option.value}
        >
          {optionLabel}
        </ToggleGroupItem>
      );
    })}
  </ToggleGroup>
);

/**
 * Column methods required by the shared sortable header.
 *
 * @property getIsSorted - Returns the current sort direction.
 * @property getNextSortingOrder - Returns the next sort direction.
 * @property toggleSorting - Advances the column sort direction.
 */
interface SortableHeaderColumn {
  getIsSorted: () => false | "asc" | "desc";
  getNextSortingOrder: () => false | "asc" | "desc";
  toggleSorting: (descending?: boolean) => void;
}

/**
 * Properties for a sortable performance-ranking header.
 *
 * @property column - TanStack column sorting API.
 * @property compact - Sizes the column to its content in the ranking table; defaults to false.
 * @property label - Human-readable column name used in the label and announcement.
 */
interface SortableHeaderProps {
  column: SortableHeaderColumn;
  compact?: boolean;
  label: string;
}

/**
 * Renders a sortable table header with an accessible sort announcement.
 *
 * @param props - Column sorting API, label, and optional compact sizing.
 * @returns A button that advances the column's sort direction.
 */
export const SortableHeader = ({
  column,
  compact = false,
  label,
}: SortableHeaderProps): ReactElement => {
  const direction = column.getIsSorted();
  const nextDirection = column.getNextSortingOrder();
  const SortIcon =
    direction === "asc"
      ? ArrowUp
      : direction === "desc"
        ? ArrowDown
        : ChevronsUpDown;

  return (
    <Button
      aria-label={`Sort ${label} ${nextDirection === "desc" ? "descending" : "ascending"}`}
      className="h-8 px-2"
      data-compact-column={compact ? "" : undefined}
      onClick={() => column.toggleSorting()}
      size="sm"
      type="button"
      variant="ghost"
    >
      {label}
      <SortIcon aria-hidden="true" data-icon="inline-end" />
    </Button>
  );
};
