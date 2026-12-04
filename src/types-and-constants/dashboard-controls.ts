import type { PerformanceRankingMode } from "@/types-and-constants/performance-ranking";

/**
 * Shareable controls supplied to a dashboard.
 * @property grok - Whether the Grok Build preset is applied.
 * @property efficient - Whether to hide outperformed configurations.
 * @property detail - Best per model or every configuration.
 * @property onChange - Commits a change to one or more of these controls.
 */
export interface DashboardControls {
  grok: boolean;
  efficient: boolean;
  detail: PerformanceRankingMode;
  onChange: (
    change: Partial<Pick<DashboardControls, "grok" | "efficient" | "detail">>,
  ) => void;
}
