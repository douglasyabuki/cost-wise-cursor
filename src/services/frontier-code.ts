import { queryOptions } from "@tanstack/react-query";

import type {
  FrontierCodePublisherPage,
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
): Promise<FrontierCodePublisherPage> =>
  parseFrontierCodeChangelog(await response.text());

/**
 * Query keys used by FrontierCode TanStack Query operations.
 */
export const frontierCodeQueryKeys = {
  all: FRONTIER_CODE_QUERY_ROOT,

  /**
   * Returns the stable query key for one leaderboard version.
   * @param version - Version associated with the snapshot.
   * @returns Stable TanStack Query key.
   */
  leaderboard: (version: FrontierCodeVersion) =>
    [...FRONTIER_CODE_QUERY_ROOT, "leaderboard", version] as const,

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
   * Returns the query configuration for one independently cached leaderboard.
   * @param version - Version to fetch.
   * @returns TanStack Query options for the requested snapshot.
   */
  getLeaderboard: (version: FrontierCodeVersion) =>
    queryOptions({
      queryKey: frontierCodeQueryKeys.leaderboard(version),
      queryFn: ({ signal }) => fetchLeaderboard(version, signal),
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
        request<FrontierCodePublisherPage>(FRONTIER_CODE_PAGE_URL, {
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
