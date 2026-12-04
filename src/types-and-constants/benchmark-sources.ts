import { ListChecksIcon, SquareTerminalIcon, TimerIcon } from "lucide-react";

/** Source metadata, a one-sentence scoring overview (`scope`), supported versions in default-first order, and benchmark metric labels. */
export const benchmarkSources = {
  "terminal-bench": {
    name: "Terminal-Bench",
    scope:
      "Agents complete 66 command-line tasks; accuracy is the share of trials that pass automated checks.",
    versions: ["4.1"],
    subset: undefined,
    mark: SquareTerminalIcon,
    scoreLabel: "Accuracy",
    costLabel: "USD / trial",
    sourceUrl: "https://www.tbench.ai/?version=4.1",
    historyLink: {
      href: "https://github.com/harbor-framework/terminal-bench/releases",
      label: "Release notes",
    },
  },
  "deep-swe": {
    name: "DeepSWE",
    scope:
      "Agents solve 113 original, long-horizon open-source tasks; Pass@1 estimates the chance of passing behavioral tests in one attempt.",
    versions: ["v1.1", "v1"],
    subset: undefined,
    mark: "deep-swe",
    scoreLabel: "Pass@1",
    costLabel: "USD / scored attempt",
    sourceUrl: "https://deepswe.datacurve.ai/",
    historyLink: {
      href: "https://deepswe.datacurve.ai/changelog",
      label: "Changelog",
    },
  },
  "frontier-code": {
    name: "FrontierCode",
    scope:
      "Tests and weighted rubrics judge whether patches for maintainer-designed tasks are ready to merge; missing a required criterion scores zero.",
    versions: ["v2.0", "v1.1", "v1"],
    subset: "main",
    mark: "frontier",
    scoreLabel: "Weighted rubric score",
    costLabel: "USD / rollout",
    sourceUrl: "https://cognition.com/frontiercode",
    historyLink: {
      href: "https://cognition.com/frontiercode#changelog",
      label: "Changelog",
    },
  },
  "ai-coding-daily": {
    name: "AI Coding Daily",
    scope:
      "Hidden tests and rubrics grade repeated tasks in existing repositories; points out of 100, with deductions for inconsistent results.",
    versions: ["live"],
    subset: undefined,
    mark: TimerIcon,
    scoreLabel: "Overall points",
    chartScoreLabel: "Score (% of 100 points)",
    costLabel: "USD / prompt",
    sourceUrl: "https://aicodingdaily.com/leaderboard",
    coverageReason:
      "Run dates only · The website update date is not tied to the feed snapshot.",
  },
  "ramp-swe-bench": {
    name: "Ramp SWE-Bench",
    scope:
      "Model judges compare native agents’ patches with changes merged at Ramp; the score is the share of completed tasks resolved.",
    versions: ["v2.1"],
    subset: "native",
    mark: ListChecksIcon,
    scoreLabel: "Resolved rate",
    costLabel: "USD / priced task",
    sourceUrl: "https://labs.ramp.com/swebench",
    coverageReason: "Run dates only · The CSV provides attempt dates.",
  },
} as const;

/** Identifier for a supported benchmark source. */
export type BenchmarkId = keyof typeof benchmarkSources;

/** Benchmark identifiers in display order. */
export const benchmarkIds = Object.keys(benchmarkSources) as BenchmarkId[];

/**
 * Formats a benchmark name with its version and optional subset.
 * @param id - Benchmark source.
 * @param version - Selected version, defaulting to the current version.
 * @param subset - Selected task subset, when relevant.
 * @returns The display label.
 */
export const getBenchmarkLabel = (
  id: BenchmarkId,
  version: string = benchmarkSources[id].versions[0],
  subset?: string,
): string =>
  [
    benchmarkSources[id].name,
    version === "live" ? "· Live" : version,
    subset && `· ${subset.charAt(0).toUpperCase()}${subset.slice(1)}`,
  ]
    .filter(Boolean)
    .join(" ");
