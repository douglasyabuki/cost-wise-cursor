/** Checks whether an unknown feed field is a plain object with named fields. */
export const isFeedRecord = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads trimmed, nonempty feed text or returns null for an absent value. */
export const readFeedText = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

/** Reads a numeric feed field, including a CSV numeric string, or returns null. */
export const readFeedNumber = (value: unknown): number | null => {
  const text = readFeedText(value);
  const number =
    typeof value === "number" ? value : text === null ? NaN : Number(text);
  return Number.isFinite(number) ? number : null;
};

/** Reads a positive USD cost, preserving absent or unreported costs as null. */
export const readBenchmarkCost = (value: unknown): number | null => {
  const cost = readFeedNumber(value);
  return cost !== null && cost > 0 ? cost : null;
};

const costFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 3,
  style: "currency",
});

/**
 * Formats a benchmark cost for display in the chart and ranking.
 * @param cost - Cost in USD.
 * @returns A USD amount with up to three decimal places.
 */
export const formatLeaderboardCost = (cost: number): string =>
  costFormatter.format(cost);

/**
 * Normalizes known model labels for grouping, colors, and Grok Build matching.
 * @param name - Published display label.
 * @param isAnthropic - Whether the publisher identifies the model as Anthropic.
 * @returns A known family label or the original model name.
 * @example formatBenchmarkModel("Opus 5.5", true) // "Claude Opus 5.5"
 */
export const formatBenchmarkModel = (
  name: string,
  isAnthropic = false,
): string =>
  isAnthropic && /^(opus|sonnet|fable|haiku)\b/i.test(name)
    ? `Claude ${name}`
    : name.replace(/^(GPT-\d+(?:\.\d+)?)-(Sol|Astra|Terra|Luna)$/i, "$1 $2");

/**
 * Finds the later valid source timestamp, retaining its original representation.
 * @param current - Timestamp already selected, if any.
 * @param candidate - Unvalidated timestamp from the feed.
 * @returns The latest valid timestamp, if one exists.
 */
export const getLatestBenchmarkTimestamp = (
  current: string | undefined,
  candidate: unknown,
): string | undefined => {
  const timestamp = readFeedText(candidate);
  if (timestamp === null || !Number.isFinite(Date.parse(timestamp)))
    return current;
  return current === undefined || Date.parse(timestamp) > Date.parse(current)
    ? timestamp
    : current;
};
