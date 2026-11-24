import { queryOptions } from "@tanstack/react-query";

import { request } from "@/utils/api";
import { parseRampSweBenchLeaderboard } from "@/utils/ramp-swe-bench";

const RESULTS_URL = "/ramp-swe-bench/results.csv";
const TIMEOUT_MS = 20_000;

const readResults = async (signal: AbortSignal): Promise<string> => {
  if (typeof DecompressionStream !== "undefined") {
    try {
      return await request(`${RESULTS_URL}.gz`, {
        signal,
        timeoutMs: TIMEOUT_MS,
        parse: (response) => {
          if (response.body === null)
            throw new Error("The Ramp export is empty.");
          const csv = response.body.pipeThrough(
            new DecompressionStream("gzip"),
          );
          return new Response(csv).text();
        },
      });
    } catch {
      signal.throwIfAborted();
      // The publisher also exposes the same results as an uncompressed CSV.
    }
  }

  return request(RESULTS_URL, {
    signal,
    timeoutMs: TIMEOUT_MS,
    parse: (response) => response.text(),
  });
};

/** Fetches Ramp's native SWE-Bench v2.1 export through same-origin routes. */
export const RampSweBenchService = {
  /** Returns cache and request options for the native SWE-Bench v2.1 results. */
  getLeaderboard: () =>
    queryOptions({
      queryKey: ["ramp-swe-bench", "2.1", "native"],
      queryFn: async ({ signal }) =>
        parseRampSweBenchLeaderboard(await readResults(signal)),
      staleTime: 15 * 60 * 1_000,
      gcTime: 24 * 60 * 60 * 1_000,
      retry: 2,
    }),
} as const;
