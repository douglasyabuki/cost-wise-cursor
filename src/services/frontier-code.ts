import { queryOptions } from "@tanstack/react-query";

import type {
  FrontierCodeChangelog,
  FrontierCodeLeaderboard,
  FrontierCodeVersion,
  FrontierCodeVersionData,
} from "@/types-and-constants/frontier-code";
import { request } from "@/utils/api";
import {
  parseFrontierCodeChangelog,
  parseFrontierCodeVersionData,
} from "@/utils/frontier-code";

const FRONTIER_CODE_QUERY_ROOT = ["frontier-code"] as const;
const FRONTIER_CODE_LEADERBOARD_URLS = {
  "v2.0": "/frontier-code/data/frontier-code-2.0/data.json",
  "v1.1": "/frontier-code/data/frontier-code-1.1/data.json",
  v1: "/frontier-code/data/frontier-code/data.json",
} as const satisfies Record<FrontierCodeVersion, string>;
const FRONTIER_CODE_PAGE_URL = "/frontier-code/frontiercode";

/**
 * Fetches and validates one published FrontierCode leaderboard.
 *
 * @param version - Benchmark version to fetch.
 * @param signal - Request cancellation signal.
 * @returns Validated leaderboard data for the requested version.
 */
const fetchLeaderboard = (
  version: FrontierCodeVersion,
  signal: AbortSignal,
): Promise<FrontierCodeVersionData> =>
  request(FRONTIER_CODE_LEADERBOARD_URLS[version], {
    signal,
    headers: {
      Accept: "application/json",
    },
    parse: async (response) =>
      parseFrontierCodeVersionData(await response.json(), version),
  });

/**
 * Parses a successful FrontierCode changelog response.
 *
 * @param response - Successful HTML response.
 * @returns Complete FrontierCode changelog history.
 */
const parseChangelogResponse = async (
  response: Response,
): Promise<FrontierCodeChangelog> =>
  parseFrontierCodeChangelog(await response.text());

/**
 * Query keys used by FrontierCode TanStack Query operations.
 */
export const frontierCodeQueryKeys = {
  all: FRONTIER_CODE_QUERY_ROOT,

  /**
   * Returns the stable query key for all supported leaderboard versions.
   *
   * @returns Stable TanStack Query key.
   */
  leaderboard: () => [...FRONTIER_CODE_QUERY_ROOT, "leaderboard"] as const,

  /**
   * Returns the stable query key for the complete changelog.
   *
   * @returns Stable TanStack Query key.
   */
  changelog: () => [...FRONTIER_CODE_QUERY_ROOT, "changelog"] as const,
} as const;

/**
 * Provides TanStack Query configuration for FrontierCode leaderboards and changelog.
 */
export const FrontierCodeService = {
  /**
   * Returns the query configuration for the supported FrontierCode versions.
   *
   * The three version documents are fetched in parallel. Version and subset
   * selection happens locally once the data is available.
   *
   * @returns TanStack Query options for FrontierCode data.
   */
  getLeaderboard: () =>
    queryOptions({
      queryKey: frontierCodeQueryKeys.leaderboard(),
      queryFn: async ({ signal }): Promise<FrontierCodeLeaderboard> => {
        const [current, revised, original] = await Promise.all([
          fetchLeaderboard("v2.0", signal),
          fetchLeaderboard("v1.1", signal),
          fetchLeaderboard("v1", signal),
        ]);

        return { "v2.0": current, "v1.1": revised, v1: original };
      },
      staleTime: 15 * 60 * 1_000,
      gcTime: 24 * 60 * 60 * 1_000,
      retry: 2,
    }),

  /**
   * Returns the query configuration for the complete FrontierCode changelog.
   *
   * @returns TanStack Query options for the changelog.
   */
  getChangelog: () =>
    queryOptions({
      queryKey: frontierCodeQueryKeys.changelog(),
      queryFn: ({ signal }) =>
        request<FrontierCodeChangelog>(FRONTIER_CODE_PAGE_URL, {
          signal,
          headers: {
            Accept: "text/html",
          },
          parse: parseChangelogResponse,
        }),
      staleTime: 60 * 60 * 1_000,
      gcTime: 24 * 60 * 60 * 1_000,
      retry: 2,
    }),
} as const;
