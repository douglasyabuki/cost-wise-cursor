import { queryOptions } from "@tanstack/react-query";

import { request } from "@/utils/api";
import { parseTerminalBenchLeaderboard } from "@/utils/terminal-bench";

const TERMINAL_BENCH_URL =
  "https://ofhuhcpkvzjlejydnvyd.supabase.co/functions/v1/leaderboard-read";

/** Fetches the public Terminal-Bench 4.1 leaderboard directly from Harbor. */
export const TerminalBenchService = {
  /** Returns cache and request options for the Terminal-Bench 4.1 snapshot. */
  getLeaderboard: () =>
    queryOptions({
      queryKey: ["terminal-bench", "4.1", "leaderboard"],
      queryFn: ({ signal }) =>
        request(TERMINAL_BENCH_URL, {
          method: "POST",
          signal,
          timeoutMs: 15_000,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package: "terminal-bench/terminal-bench",
            name: "4-1-0",
          }),
          parse: async (response) =>
            parseTerminalBenchLeaderboard(await response.json()),
        }),
      staleTime: 15 * 60 * 1_000,
      gcTime: 24 * 60 * 60 * 1_000,
      retry: 2,
    }),
} as const;
