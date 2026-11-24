import type { ModelEfficiencyCandidate } from "@/utils/model-efficiency";

/**
 * Published configuration with a fractional score and an observed unit cost.
 * @property effort - Published reasoning effort, if available.
 * @property harness - Published agent harness, if available.
 * @property attempts - Number of attempts represented by the score, if reported.
 * @property pricedAttempts - Number of attempts represented by the mean cost, if known.
 */
export interface CostLeaderboardRow extends ModelEfficiencyCandidate {
  effort: string | null;
  harness: string | null;
  attempts?: number;
  pricedAttempts?: number;
}

/**
 * One validated benchmark snapshot.
 * @property rows - Comparable configurations from the same benchmark.
 * @property updatedAt - Publisher's leaderboard update timestamp, if supplied.
 * @property latestRun - Most recent timestamp reported in the source results.
 */
export interface CostLeaderboard {
  rows: CostLeaderboardRow[];
  updatedAt?: string;
  latestRun?: string;
}
