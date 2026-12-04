import Papa from "papaparse";

import type {
  CostLeaderboard,
  CostLeaderboardRow,
} from "@/types-and-constants/cost-leaderboard";
import {
  getLatestBenchmarkTimestamp,
  readBenchmarkCost,
  readFeedText,
} from "@/utils/cost-leaderboard";

const REQUIRED_FIELDS = [
  "result_key",
  "instance_id",
  "model",
  "harness",
  "agent_status",
  "eval_status",
  "resolved",
  "agent_cost_usd",
  "timestamp",
] as const;

type RampCsvRow = Record<(typeof REQUIRED_FIELDS)[number], string | undefined>;
type Attempt = { completed: boolean; resolved: boolean; cost: number | null };
type Configuration = {
  model: string;
  harness: string;
  effort: string | null;
  attempts: Map<string, Attempt>;
};

const MODEL_WORDS: Readonly<Record<string, string>> = {
  ai: "AI",
  deepseek: "DeepSeek",
  mai: "MAI",
};
const HARNESS_LABELS: Readonly<Record<string, string>> = {
  "claude-code": "Claude Code",
  codex: "Codex",
  "deepseek-harness": "DeepSeek Harness",
};
const EFFORT_SUFFIX = /-(xhigh|ultra|max|high|medium|low|minimal|none)$/i;

const capitalize = (word: string): string =>
  word.charAt(0).toUpperCase() + word.slice(1);

const formatRampModel = (model: string): string =>
  model
    .replace(/^(claude-[a-z]+-\d+)-(\d+)(?=-|$)/i, "$1.$2")
    .split("-")
    .map((word) => MODEL_WORDS[word] ?? capitalize(word))
    .join(" ")
    .replace(/^Gpt /, "GPT-");

const completedEvalStatuses = new Set(["done", "failed", "skipped"]);

const readAttempt = (row: RampCsvRow): Attempt => {
  const { agent_status: agentStatus, eval_status: evalStatus } = row;
  // Match the publisher's completion rules, including agent failures.
  const completed =
    agentStatus === "no_patch" ||
    agentStatus === "failed" ||
    (agentStatus === "done" &&
      evalStatus !== "pending" &&
      evalStatus !== "running") ||
    completedEvalStatuses.has(evalStatus ?? "");
  return {
    completed,
    resolved: row.resolved?.toLowerCase() === "true",
    cost: readBenchmarkCost(row.agent_cost_usd),
  };
};

/**
 * Parses Ramp's native SWE-Bench v2.1 export and aggregates attempted tasks.
 * @param csv - Publisher CSV with one result row per attempt.
 * @returns One row per native model and harness with resolved rate and mean USD.
 * @throws When the file is invalid or contains no completed results.
 */
export const parseRampSweBenchLeaderboard = (csv: string): CostLeaderboard => {
  const parsed = Papa.parse<RampCsvRow>(csv, {
    header: true,
    skipEmptyLines: "greedy",
  });
  const invalidExport = "Ramp SWE-Bench returned an invalid results export.";
  if (
    parsed.errors.length > 0 ||
    !REQUIRED_FIELDS.every((field) => parsed.meta.fields?.includes(field))
  ) {
    throw new Error(invalidExport);
  }

  const configurations = new Map<string, Configuration>();
  let latestRun: string | undefined;
  for (const row of parsed.data) {
    const result = readFeedText(row.result_key);
    const task = readFeedText(row.instance_id);
    const modelId = readFeedText(row.model);
    const harnessId = readFeedText(row.harness);
    if (
      result === null ||
      task === null ||
      modelId === null ||
      harnessId === null
    ) {
      throw new Error(invalidExport);
    }

    const config = JSON.stringify([modelId, harnessId]);
    let configuration = configurations.get(config);
    if (configuration === undefined) {
      const name = modelId.slice(modelId.lastIndexOf("/") + 1);
      configuration = {
        model: formatRampModel(name.replace(EFFORT_SUFFIX, "")),
        harness:
          HARNESS_LABELS[harnessId] ??
          harnessId.split("-").map(capitalize).join(" "),
        effort: EFFORT_SUFFIX.exec(name)?.[1] ?? null,
        attempts: new Map(),
      };
      configurations.set(config, configuration);
    }

    const attempt = readAttempt(row);
    const existing = configuration.attempts.get(task);
    if (
      existing === undefined ||
      (attempt.completed &&
        (!existing.completed || (attempt.resolved && !existing.resolved)))
    ) {
      configuration.attempts.set(task, attempt);
    }
    if (attempt.completed) {
      latestRun = getLatestBenchmarkTimestamp(latestRun, row.timestamp);
    }
  }

  const rows: CostLeaderboardRow[] = [];
  for (const [config, configuration] of configurations) {
    let completed = 0;
    let resolved = 0;
    let pricedAttempts = 0;
    let totalCost = 0;
    for (const attempt of configuration.attempts.values()) {
      if (!attempt.completed) continue;
      completed += 1;
      if (attempt.resolved) resolved += 1;
      if (attempt.cost !== null) {
        pricedAttempts += 1;
        totalCost += attempt.cost;
      }
    }

    if (completed > 0) {
      rows.push({
        config,
        model: configuration.model,
        harness: configuration.harness,
        effort: configuration.effort,
        attempts: completed,
        pricedAttempts,
        score: resolved / completed,
        cost: pricedAttempts > 0 ? totalCost / pricedAttempts : null,
      });
    }
  }
  if (rows.length === 0)
    throw new Error("Ramp SWE-Bench has no completed results.");
  return { rows, latestRun };
};
