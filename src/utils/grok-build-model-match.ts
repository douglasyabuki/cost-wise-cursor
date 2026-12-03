/**
 * Strategy used to match a benchmark model to a Grok Build model.
 */
export type ModelMatchStrategy = "exact" | "alias" | "token-order";

/**
 * Describes a successful match between a benchmark model and a Grok Build model.
 *
 * @property benchmarkName - Original benchmark model name.
 * @property grokBuildModel - Matched Grok Build model record.
 * @property grokBuildName - Grok Build model name used for the match.
 * @property strategy - Matching strategy that produced the result.
 */
export interface GrokBuildModelMatch<T> {
  grokBuildModel: T;
  grokBuildName: string;
  benchmarkName: string;
  strategy: ModelMatchStrategy;
}

/**
 * Benchmark row enriched with its corresponding Grok Build model.
 *
 * @property grokBuildMatch - Matched Grok Build model, or `null` when unmatched.
 */
export type GrokBuildMatchedRow<Row extends { model: string }, T> = Row & {
  grokBuildMatch: GrokBuildModelMatch<T> | null;
};

interface GrokBuildModelCandidate<T> {
  grokBuildModel: T;
  grokBuildName: string;
  normalizedName: string;
  signature: string;
}

/**
 * Explicit mappings for benchmark model names whose names differ semantically.
 *
 * Keys use a benchmark format. Values use the normalized Grok Build format.
 */
const GROK_BUILD_NAME_BY_BENCHMARK_NAME: Readonly<Record<string, string>> = {
  "gemini-3-1-pro-preview": "gemini-3-1-pro",
};

/**
 * Converts a model name into a lowercase, hyphen-separated identifier.
 *
 * @param modelName - Model name from a benchmark or Grok Build.
 * @returns Normalized model name.
 *
 * @example
 * normalizeModelName("GPT-5.6 Sol");
 * // "gpt-5-6-sol"
 */
export const normalizeModelName = (modelName: string): string => {
  return modelName
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

/**
 * Creates a model signature that preserves version order but ignores the
 * position of descriptive words.
 *
 * This allows "Claude 4.6 Sonnet" to match "claude-sonnet-4-6" without
 * treating versions such as 4.6 and 6.4 as equivalent.
 *
 * @param normalizedName - Normalized model name.
 * @returns Model identity signature.
 */
const createModelSignature = (normalizedName: string): string => {
  const tokens = normalizedName.split("-").filter(Boolean);

  const versionTokens = tokens.filter((token) => /^\d+$/.test(token));

  const identityTokens = tokens.filter((token) => !/^\d+$/.test(token)).sort();

  return `${identityTokens.join("|")}::${versionTokens.join(".")}`;
};

/**
 * Creates a complete Grok Build model match from a candidate.
 *
 * @param candidate - Matched Grok Build model candidate.
 * @param benchmarkName - Original benchmark model name.
 * @param strategy - Strategy used to find the match.
 * @returns Complete Grok Build model match.
 */
const createGrokBuildModelMatch = <T>(
  candidate: GrokBuildModelCandidate<T>,
  benchmarkName: string,
  strategy: ModelMatchStrategy,
): GrokBuildModelMatch<T> => {
  return {
    grokBuildModel: candidate.grokBuildModel,
    grokBuildName: candidate.grokBuildName,
    benchmarkName,
    strategy,
  };
};

/**
 * Finds the corresponding Grok Build model for a benchmark model name.
 *
 * Matching order:
 * 1. Exact normalized name
 * 2. Explicit alias
 * 3. Same identity tokens and version, with different token order
 *
 * @param benchmarkName - Canonical benchmark model name.
 * @param grokBuildModels - Grok Build model records.
 * @param getGrokBuildName - Returns the name from a Grok Build model record.
 * @returns The matched Grok Build model and strategy, or `null`.
 */
export const matchGrokBuildModel = <T>(
  benchmarkName: string,
  grokBuildModels: readonly T[],
  getGrokBuildName: (model: T) => string,
): GrokBuildModelMatch<T> | null => {
  const normalizedBenchmarkName = normalizeModelName(benchmarkName);

  if (!normalizedBenchmarkName) {
    return null;
  }

  const candidates: GrokBuildModelCandidate<T>[] = grokBuildModels.map(
    (grokBuildModel) => {
      const grokBuildName = getGrokBuildName(grokBuildModel);
      const normalizedName = normalizeModelName(grokBuildName);

      return {
        grokBuildModel,
        grokBuildName,
        normalizedName,
        signature: createModelSignature(normalizedName),
      };
    },
  );

  const exactMatch = candidates.find(
    ({ normalizedName }) => normalizedName === normalizedBenchmarkName,
  );

  if (exactMatch) {
    return createGrokBuildModelMatch(exactMatch, benchmarkName, "exact");
  }

  const alias = GROK_BUILD_NAME_BY_BENCHMARK_NAME[normalizedBenchmarkName];

  if (alias) {
    const aliasMatch = candidates.find(
      ({ normalizedName }) => normalizedName === alias,
    );

    if (aliasMatch) {
      return createGrokBuildModelMatch(aliasMatch, benchmarkName, "alias");
    }
  }

  const targetSignature = createModelSignature(normalizedBenchmarkName);

  const signatureMatches = candidates.filter(
    ({ signature }) => signature === targetSignature,
  );

  const uniqueNames = new Set(
    signatureMatches.map(({ normalizedName }) => normalizedName),
  );

  // Refuse missing or ambiguous matches.
  if (signatureMatches.length === 0 || uniqueNames.size !== 1) {
    return null;
  }

  const signatureMatch = signatureMatches[0];

  if (!signatureMatch) {
    return null;
  }

  return createGrokBuildModelMatch(
    signatureMatch,
    benchmarkName,
    "token-order",
  );
};

/**
 * Matches Grok Build models to benchmark leaderboard rows.
 *
 * Each unique benchmark model is matched once, while every returned row
 * receives the same stable `grokBuildMatch` property.
 *
 * @param rows - Benchmark leaderboard rows.
 * @param grokBuildModels - Grok Build model records.
 * @param getGrokBuildName - Returns the name from a Grok Build model record.
 * @returns Leaderboard rows with their Grok Build match or `null`.
 */
export const matchLeaderboardRows = <Row extends { model: string }, T>(
  rows: readonly Row[],
  grokBuildModels: readonly T[],
  getGrokBuildName: (model: T) => string,
): GrokBuildMatchedRow<Row, T>[] => {
  const matchesByModel = new Map<string, GrokBuildModelMatch<T> | null>();

  rows.forEach((row) => {
    if (matchesByModel.has(row.model)) {
      return;
    }

    matchesByModel.set(
      row.model,
      matchGrokBuildModel(row.model, grokBuildModels, getGrokBuildName),
    );
  });

  return rows.map((row) => ({
    ...row,
    grokBuildMatch: matchesByModel.get(row.model) ?? null,
  }));
};

/**
 * Prepares the Grok Build models preset from benchmark rows with catalog matches.
 * @param rows - Benchmark configurations enriched by `matchLeaderboardRows`.
 * @returns Matched configuration IDs and the number of distinct matched models.
 */
export const getGrokBuildFilterConfigs = (
  rows: readonly GrokBuildMatchedRow<
    { config: string; model: string },
    unknown
  >[],
) => {
  const grokBuildConfigs = new Set<string>();
  const grokBuildModels = new Set<string>();

  for (const row of rows) {
    if (!row.grokBuildMatch) continue;
    grokBuildConfigs.add(row.config);
    grokBuildModels.add(row.model);
  }

  return { grokBuildConfigs, grokBuildMatchedCount: grokBuildModels.size };
};
