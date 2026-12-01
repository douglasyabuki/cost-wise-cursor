/**
 * Supported FrontierCode benchmark versions.
 */
export type FrontierCodeVersion = "v2.0" | "v1.1" | "v1";

/**
 * Supported FrontierCode task subsets.
 */
export type FrontierCodeSubset = "main" | "extended";

/**
 * One raw FrontierCode result for a model, effort, and task subset.
 */
export interface FrontierCodeResult {
  correct: number;
  new_score: number;
  cost: number | null;
  tokens?: number | null;
  flagged_rate?: number | null;
}

/**
 * Raw data for one FrontierCode benchmark version.
 */
export interface FrontierCodeVersionData {
  models: readonly string[];
  harness: Readonly<Record<string, string>>;
  efforts: Readonly<Record<string, readonly string[]>>;
  subsets: Readonly<{ main: number; extended?: number }>;
  data: Readonly<
    Record<
      string,
      Readonly<Record<string, Readonly<Record<string, FrontierCodeResult>>>>
    >
  >;
}

/**
 * Validated FrontierCode data indexed by benchmark version.
 */
export type FrontierCodeLeaderboard = Readonly<
  Record<FrontierCodeVersion, FrontierCodeVersionData>
>;

/**
 * Flattened FrontierCode configuration used by charts and filters.
 */
export interface FrontierCodeLeaderboardRow {
  model: string;
  harness: string;
  reasoning_effort: string;
  config: string;
  score: number;
  pass_rate: number;
  cost: number | null;
  flagged_rate: number | null;
}

/**
 * One category and its updates from a FrontierCode changelog date.
 */
export interface FrontierCodeChangelogSection {
  category: string;
  items: string[];
}

/**
 * All updates published on one FrontierCode changelog date.
 */
export interface FrontierCodeChangelogEntry {
  date: string;
  sections: FrontierCodeChangelogSection[];
}

/**
 * FrontierCode changelog history in the source's newest-first order.
 */
export type FrontierCodeChangelog = FrontierCodeChangelogEntry[];
