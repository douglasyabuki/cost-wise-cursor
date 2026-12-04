import {
  type BenchmarkId,
  benchmarkIds,
  benchmarkSources,
} from "@/types-and-constants/benchmark-sources";
import type { PerformanceRankingMode } from "@/types-and-constants/performance-ranking";

/** The URL-owned benchmark source, version, subset, and display preferences. */
export interface BenchmarkSelection {
  id: BenchmarkId;
  version: string;
  subset?: string;
  grok: boolean;
  efficient: boolean;
  detail: PerformanceRankingMode;
}

/**
 * Returns a benchmark's default controls.
 * @param id - Benchmark source.
 * @returns Initial source, version, subset, and display preferences.
 */
export const getBenchmarkDefaults = (id: BenchmarkId): BenchmarkSelection => ({
  id,
  version: benchmarkSources[id].versions[0],
  subset: benchmarkSources[id].subset,
  grok: false,
  efficient: false,
  detail: "best",
});

/**
 * Reads shareable benchmark controls and resolves invalid values to defaults.
 * @param href - Path and search string.
 * @returns The resolved selection and whether its URL needs replacement.
 */
export const readBenchmarkRoute = (href: string) => {
  const [path, search] = href.split("?");
  const [, , source] = path.split("/");
  const id = benchmarkIds.find((value) => value === source) ?? "terminal-bench";
  const defaults = getBenchmarkDefaults(id);
  const params = new URLSearchParams(search);
  const supportedVersions: readonly string[] = benchmarkSources[id].versions;
  const version = params.get("version");
  const subset = params.get("subset");
  const models = params.get("models");
  const efficient = params.get("efficient");
  const detail = params.get("detail");
  const validSubset =
    subset === defaults.subset ||
    (id === "frontier-code" && subset === "extended");
  const selection: BenchmarkSelection = {
    ...defaults,
    version:
      version && supportedVersions.includes(version)
        ? version
        : defaults.version,
    subset: subset && validSubset ? subset : defaults.subset,
    grok: models === "grok",
    efficient: efficient === "1",
    detail: detail === "all" ? "all" : "best",
  };
  const invalid =
    (path !== "/benchmarks" && path !== `/benchmarks/${id}`) ||
    (version !== null && version !== selection.version) ||
    (subset !== null && !validSubset) ||
    (models !== null && models !== "grok") ||
    (efficient !== null && efficient !== "1") ||
    (detail !== null && detail !== "all" && detail !== "best") ||
    ["version", "subset", "models", "efficient", "detail"].some(
      (key) => params.getAll(key).length > 1,
    );
  return { selection, invalid };
};

/**
 * Creates a direct link for a specific benchmark view.
 * @param selection - Validated source and controls.
 * @returns A dashboard path with the exact version and applicable subset.
 */
export const getBenchmarkUrl = (selection: BenchmarkSelection): string => {
  const params = new URLSearchParams({ version: selection.version });
  if (selection.subset) params.set("subset", selection.subset);
  if (selection.grok) params.set("models", "grok");
  if (selection.efficient) params.set("efficient", "1");
  if (selection.detail === "all") params.set("detail", "all");
  return `/benchmarks/${selection.id}?${params}`;
};
