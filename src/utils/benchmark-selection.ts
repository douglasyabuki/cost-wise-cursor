import type { CostLeaderboardRow } from "@/types-and-constants/cost-leaderboard";
import type { DeepSweLeaderboardRow } from "@/types-and-constants/deep-swe";
import type { FrontierCodeLeaderboardRow } from "@/types-and-constants/frontier-code";
import type { GrokBuildModelPrice } from "@/types-and-constants/grok-build";
import { getReasoningEffort } from "@/utils/deep-swe";
import {
  getGrokBuildFilterConfigs,
  matchLeaderboardRows,
} from "@/utils/grok-build-model-match";
import {
  getLessEfficientConfigIds,
  getReasoningEffortOrder,
  type ModelEfficiencyCandidate,
} from "@/utils/model-efficiency";

/**
 * Projects a DeepSWE row into its comparable configuration metrics.
 * @param row - Parsed DeepSWE configuration.
 * @returns Pass@1 and mean USD per scored attempt with configuration identity.
 */
export const projectDeepSweRow = (
  row: DeepSweLeaderboardRow,
): CostLeaderboardRow => ({
  config: row.config,
  model: row.model,
  harness: row.harness,
  effort: getReasoningEffort(row),
  score: row.pass_at_1,
  cost: row.mean_cost_usd,
});

/**
 * Projects a FrontierCode row into its comparable configuration metrics.
 * @param row - Result for one version and subset.
 * @returns Weighted score and mean USD per rollout with configuration identity.
 */
export const projectFrontierCodeRow = (
  row: FrontierCodeLeaderboardRow,
): CostLeaderboardRow => ({
  ...row,
  effort: row.reasoning_effort,
});

/**
 * Resolves the Grok Build preset against the rows of a benchmark snapshot.
 * @param rows - Benchmark configurations with stable IDs.
 * @param catalog - Validated catalog, or undefined while unavailable.
 * @returns Configuration IDs for matches to the catalog.
 */
export const getMatchedConfigIds = (
  rows: readonly { config: string; model: string }[],
  catalog: readonly GrokBuildModelPrice[] | undefined,
): ReadonlySet<string> =>
  getGrokBuildFilterConfigs(
    matchLeaderboardRows(rows, catalog ?? [], (item) => item.model),
  ).grokBuildConfigs;

/**
 * Resolves the preset and any local overrides before applying cross-model efficiency.
 * @param rows - Original dashboard rows.
 * @param project - Projects each row's score and observed cost.
 * @param options - Selected preset, local overrides, Clear state, and efficiency choice.
 * @returns Selected configuration IDs, hidden IDs, and visible source rows.
 */
export const getBenchmarkConfigurationView = <
  Row extends { config: string; model: string },
>(
  rows: readonly Row[],
  project: (row: Row) => ModelEfficiencyCandidate,
  options: {
    preset?: ReadonlySet<string>;
    overrides?: ReadonlyMap<string, boolean>;
    cleared?: boolean;
    efficient: boolean;
  },
) => {
  const { preset, overrides, cleared, efficient } = options;
  const selected = rows.filter(
    (row) =>
      overrides?.get(row.config) ??
      (!cleared && (preset?.has(row.config) ?? true)),
  );
  const hiddenConfigIds = efficient
    ? getLessEfficientConfigIds(selected.map(project))
    : new Set<string>();
  return {
    selectedConfigs: new Set(selected.map((row) => row.config)),
    hiddenConfigIds,
    visibleRows: selected.filter((row) => !hiddenConfigIds.has(row.config)),
  };
};

/**
 * Sorts configurations within a shortlist section.
 * @param first - First configuration.
 * @param second - Second configuration.
 * @returns Descending score, with model, harness, effort, and configuration ID as tie-breakers.
 */
export const comparePicksRows = (
  first: CostLeaderboardRow,
  second: CostLeaderboardRow,
) =>
  second.score - first.score ||
  first.model.localeCompare(second.model, "en-US", { numeric: true }) ||
  (first.harness ?? "").localeCompare(second.harness ?? "", "en-US") ||
  getReasoningEffortOrder(first.effort ?? "") -
    getReasoningEffortOrder(second.effort ?? "") ||
  (first.effort ?? "").localeCompare(second.effort ?? "", "en-US") ||
  first.config.localeCompare(second.config, "en-US");
