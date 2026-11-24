import { queryOptions } from "@tanstack/react-query";

import { parseAiCodingDailyLeaderboard } from "@/utils/ai-coding-daily";
import { request } from "@/utils/api";

const AI_CODING_DAILY_URL = "/ai-coding-daily/mcp/leaderboard";

/** Fetches AI Coding Daily results through the same-origin leaderboard route. */
export const AiCodingDailyService = {
  /** Returns cache and request options for the current AI Coding Daily results. */
  getLeaderboard: () =>
    queryOptions({
      queryKey: ["ai-coding-daily", "leaderboard"],
      queryFn: ({ signal }) =>
        request(AI_CODING_DAILY_URL, {
          method: "POST",
          signal,
          timeoutMs: 15_000,
          headers: {
            Accept: "application/json, text/event-stream",
            "Content-Type": "application/json",
            "MCP-Protocol-Version": "2025-06-18",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: { name: "query-leaderboard", arguments: { limit: 200 } },
          }),
          parse: async (response) =>
            parseAiCodingDailyLeaderboard(await response.json()),
        }),
      staleTime: 15 * 60 * 1_000,
      gcTime: 24 * 60 * 60 * 1_000,
      retry: 2,
    }),
} as const;
