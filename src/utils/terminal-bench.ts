import type {
  CostLeaderboard,
  CostLeaderboardRow,
} from "@/types-and-constants/cost-leaderboard";
import {
  formatBenchmarkModel,
  getLatestBenchmarkTimestamp,
  isFeedRecord,
  readBenchmarkCost,
  readFeedNumber,
  readFeedText,
} from "@/utils/cost-leaderboard";

const readLabel = (value: unknown): string | null =>
  isFeedRecord(value) ? readFeedText(value.label) : null;

/**
 * Parses the public Terminal-Bench 4.1 leaderboard into ranked configurations.
 * @param payload - Harbor leaderboard API response.
 * @returns Displayed rows with fractional accuracy and mean USD per trial.
 * @throws When the leaderboard or a displayed result is malformed or empty.
 */
export const parseTerminalBenchLeaderboard = (
  payload: unknown,
): CostLeaderboard => {
  const invalidResponse = "Terminal-Bench returned an invalid leaderboard.";
  if (
    !isFeedRecord(payload) ||
    !isFeedRecord(payload.leaderboard) ||
    !Array.isArray(payload.rows)
  ) {
    throw new Error(invalidResponse);
  }

  const { leaderboard } = payload;
  const isExpectedSnapshot =
    leaderboard.name === "4-1-0" &&
    (leaderboard.package === undefined ||
      leaderboard.package === "terminal-bench/terminal-bench");
  let latestRun: string | undefined;
  const rows = new Map<string, CostLeaderboardRow>();
  for (const item of payload.rows as unknown[]) {
    if (!isFeedRecord(item)) throw new Error(invalidResponse);
    if (item.status !== "display") continue;
    if (!isFeedRecord(item.metadata) || !isFeedRecord(item.metrics)) {
      throw new Error(invalidResponse);
    }

    latestRun = getLatestBenchmarkTimestamp(latestRun, item.metadata.date);
    const name = readLabel(item.metadata.model_display);
    const harness = readLabel(item.metadata.agent_display);
    const effort = readFeedText(item.metadata.reasoning_effort);
    const accuracy = readFeedNumber(item.metrics.accuracy);
    if (name === null || accuracy === null || accuracy < 0 || accuracy > 100) {
      throw new Error(invalidResponse);
    }

    const organization = readLabel(item.metadata.model_org);
    const model = formatBenchmarkModel(name, organization === "Anthropic");
    const config = JSON.stringify([organization, model, harness, effort]);
    const trials = readFeedNumber(item.metrics.n_trials ?? item.n_trials);
    const attempts =
      trials !== null && Number.isInteger(trials) && trials > 0
        ? trials
        : undefined;
    const total = readBenchmarkCost(item.metrics.total_cost_usd);
    // The source lists the preferred result first for a configuration.
    if (!rows.has(config)) {
      rows.set(config, {
        config,
        model,
        harness,
        effort,
        attempts,
        score: accuracy / 100,
        cost:
          total !== null && attempts !== undefined ? total / attempts : null,
      });
    }
  }

  if (rows.size === 0)
    throw new Error("Terminal-Bench has no published results.");
  return {
    rows: [...rows.values()],
    updatedAt: isExpectedSnapshot
      ? (readFeedText(leaderboard.updated_at) ?? undefined)
      : undefined,
    latestRun,
  };
};
