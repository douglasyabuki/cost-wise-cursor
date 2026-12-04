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

/** Maximum published AI Coding Daily overall score in points. */
export const AI_CODING_DAILY_MAXIMUM_SCORE = 100;

/**
 * Formats a fractional AI Coding Daily score as points out of the maximum.
 * @param fraction - Score between 0 and 1.
 * @returns Points with two decimals and the maximum.
 * @example formatAiCodingDailyScore(0.8125) // "81.25 / 100"
 */
export const formatAiCodingDailyScore = (fraction: number): string =>
  `${(fraction * AI_CODING_DAILY_MAXIMUM_SCORE).toFixed(2)} / ${AI_CODING_DAILY_MAXIMUM_SCORE}`;

/**
 * Parses the AI Coding Daily MCP leaderboard tool response.
 * @param payload - JSON-RPC response for query-leaderboard.
 * @returns Configurations with fractional scores and mean USD per prompt.
 * @throws When the tool fails or the source returns incomplete or invalid data.
 */
export const parseAiCodingDailyLeaderboard = (
  payload: unknown,
): CostLeaderboard => {
  if (
    !isFeedRecord(payload) ||
    payload.error != null ||
    !isFeedRecord(payload.result) ||
    payload.result.isError === true ||
    !isFeedRecord(payload.result.structuredContent)
  ) {
    throw new Error("AI Coding Daily could not return leaderboard data.");
  }

  const content = payload.result.structuredContent;
  const items = content.rows;
  if (
    !Array.isArray(items) ||
    items.length !== content.returned_rows ||
    items.length !== content.total_rows
  ) {
    throw new Error("AI Coding Daily returned an incomplete leaderboard.");
  }
  if (items.length === 0)
    throw new Error("AI Coding Daily has no published results.");

  const rows = new Map<string, CostLeaderboardRow>();
  let latestRun: string | undefined;
  for (const item of items as unknown[]) {
    if (!isFeedRecord(item))
      throw new Error("AI Coding Daily returned an invalid result.");
    const name = readFeedText(item.model_name);
    const score = readFeedNumber(item.total_score);
    if (
      name === null ||
      score === null ||
      score < 0 ||
      score > AI_CODING_DAILY_MAXIMUM_SCORE
    ) {
      throw new Error("AI Coding Daily returned an invalid result.");
    }

    const isAnthropic = /^(opus|sonnet|fable|haiku)$/i.test(
      readFeedText(item.model_family) ?? "",
    );
    const model = formatBenchmarkModel(name, isAnthropic);
    const harness = readFeedText(item.harness);
    const effort = readFeedText(item.effort_level);
    const config = JSON.stringify([
      model,
      harness,
      effort?.toLowerCase() ?? null,
    ]);
    latestRun = getLatestBenchmarkTimestamp(latestRun, item.last_tested_on);
    if (!rows.has(config)) {
      rows.set(config, {
        config,
        model,
        harness,
        effort,
        score: score / AI_CODING_DAILY_MAXIMUM_SCORE,
        cost: readBenchmarkCost(item.avg_cost_per_prompt),
      });
    }
  }

  return { rows: [...rows.values()], latestRun };
};
