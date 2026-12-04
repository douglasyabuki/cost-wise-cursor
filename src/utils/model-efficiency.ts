const REASONING_EFFORT_ORDER: readonly string[] = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
];

/**
 * Orders published reasoning-effort labels from lowest to highest.
 * @param effort - Case-insensitive reasoning-effort label.
 * @returns A sort rank, with unrecognized labels after the standard levels.
 * @example getReasoningEffortOrder("High") // 4
 */
export const getReasoningEffortOrder = (effort: string): number => {
  const index = REASONING_EFFORT_ORDER.indexOf(effort.toLowerCase());
  return index === -1 ? REASONING_EFFORT_ORDER.length : index;
};

/**
 * A selected benchmark configuration used to compare model efficiency.
 *
 * @property config - Stable configuration identifier.
 * @property model - Model identifier for the configuration.
 * @property score - Fractional benchmark score.
 * @property cost - Benchmark cost in US dollars, or `null` when unavailable.
 */
export interface ModelEfficiencyCandidate {
  config: string;
  model: string;
  score: number;
  cost: number | null;
}

/**
 * Returns whether a candidate is beaten by another configuration on cost and score.
 *
 * @param candidate - Configuration being evaluated.
 * @param candidates - Currently selected benchmark configurations.
 * @returns Whether another configuration has lower cost and at least the same score.
 */
const isCandidateOutperformed = (
  candidate: ModelEfficiencyCandidate,
  candidates: readonly ModelEfficiencyCandidate[],
): boolean => {
  const candidateCost = candidate.cost;

  if (
    candidateCost === null ||
    !Number.isFinite(candidateCost) ||
    candidateCost <= 0 ||
    !Number.isFinite(candidate.score)
  ) {
    return false;
  }

  return candidates.some(
    (competitor) =>
      competitor.config !== candidate.config &&
      competitor.cost !== null &&
      Number.isFinite(competitor.cost) &&
      competitor.cost > 0 &&
      competitor.cost < candidateCost &&
      Number.isFinite(competitor.score) &&
      competitor.score >= candidate.score,
  );
};

/**
 * Returns selected configurations that are outperformed by another configuration.
 *
 * A configuration is outperformed when any other configuration, including
 * another reasoning effort of the same model, has a strictly lower positive
 * finite cost and an equal or higher finite score. The comparison is performed
 * independently for every selected configuration, so one model can retain
 * useful levels while its outperformed levels are hidden.
 *
 * @param candidates - Currently selected benchmark configurations.
 * @example
 * ```ts
 * const hiddenConfigIds = getLessEfficientConfigIds(candidates);
 * const visibleRows = rows.filter((row) => !hiddenConfigIds.has(row.config));
 * ```
 *
 * @returns Stable configuration identifiers that should be hidden.
 */
export const getLessEfficientConfigIds = (
  candidates: readonly ModelEfficiencyCandidate[],
): ReadonlySet<string> => {
  const lessEfficientConfigIds = new Set<string>();

  candidates.forEach((candidate) => {
    if (isCandidateOutperformed(candidate, candidates)) {
      lessEfficientConfigIds.add(candidate.config);
    }
  });

  return lessEfficientConfigIds;
};
