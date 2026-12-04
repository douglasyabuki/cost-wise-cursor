import { queryOptions } from "@tanstack/react-query";

import type {
  DeepSweChangelog,
  DeepSweLeaderboard,
  DeepSweVersion,
} from "@/types-and-constants/deep-swe";
import { request } from "@/utils/api";
import { isFeedRecord } from "@/utils/cost-leaderboard";
import {
  parseDeepSweChangelog,
  parseDeepSweLeaderboard,
} from "@/utils/deep-swe";

const DEFAULT_DEEP_SWE_VERSION: DeepSweVersion = "v1";

const DEEP_SWE_QUERY_ROOT = ["deep-swe"] as const;

const DEEP_SWE_LEADERBOARD_URLS = {
  "v1.1": "/deep-swe/artifacts/v1.1/leaderboard-live.json",
  v1: "/deep-swe/artifacts/v1/leaderboard-live.json",
} as const satisfies Record<DeepSweVersion, string>;
const DEEP_SWE_CHANGELOG_URL = "/deep-swe/changelog";

/**
 * Parses and validates a DeepSWE leaderboard response.
 *
 * @param response - Successful JSON response.
 * @returns Parsed leaderboard data.
 * @throws When the response structure is invalid.
 */
const parseLeaderboardResponse = async (
  response: Response,
  version: DeepSweVersion,
): Promise<DeepSweLeaderboard> => {
  const payload: unknown = await response.json();
  const leaderboard = parseDeepSweLeaderboard(payload);
  // The versioned artifact URL binds the date unless the payload explicitly disagrees.
  if (
    isFeedRecord(payload) &&
    typeof payload.version === "string" &&
    payload.version.replace(/^v/i, "") !== version.slice(1)
  ) {
    return { ...leaderboard, generated_at: undefined };
  }
  return leaderboard;
};

/**
 * Parses a successful DeepSWE changelog response.
 *
 * @param response - Successful HTML response.
 * @returns Complete DeepSWE changelog history.
 */
const parseChangelogResponse = async (
  response: Response,
): Promise<DeepSweChangelog> => parseDeepSweChangelog(await response.text());

/**
 * Fetches a DeepSWE leaderboard.
 *
 * @param version - DeepSWE benchmark version.
 * @param signal - Request cancellation signal.
 * @returns Parsed leaderboard data.
 */
const fetchLeaderboard = (
  version: DeepSweVersion,
  signal?: AbortSignal,
): Promise<DeepSweLeaderboard> =>
  request<DeepSweLeaderboard>(DEEP_SWE_LEADERBOARD_URLS[version], {
    signal,
    headers: {
      Accept: "application/json",
    },
    parse: (response) => parseLeaderboardResponse(response, version),
  });

/**
 * Query keys for DeepSWE data.
 */
export const deepSweQueryKeys = {
  all: DEEP_SWE_QUERY_ROOT,

  /**
   * Returns the leaderboard query key for a version.
   *
   * @param version - DeepSWE benchmark version.
   * @returns Stable TanStack Query key.
   */
  leaderboard: (version: DeepSweVersion = DEFAULT_DEEP_SWE_VERSION) =>
    [...DEEP_SWE_QUERY_ROOT, "leaderboard", version] as const,

  /**
   * Returns the stable query key for the complete changelog.
   *
   * @returns Stable TanStack Query key.
   */
  changelog: () => [...DEEP_SWE_QUERY_ROOT, "changelog"] as const,
} as const;

/**
 * TanStack Query configurations for DeepSWE data.
 */
export const DeepSweService = {
  /**
   * Returns the leaderboard query configuration.
   *
   * @param version - DeepSWE benchmark version.
   * @returns TanStack Query options for the leaderboard.
   */
  getLeaderboard: (version: DeepSweVersion = DEFAULT_DEEP_SWE_VERSION) =>
    queryOptions({
      queryKey: deepSweQueryKeys.leaderboard(version),

      queryFn: ({ signal }) => fetchLeaderboard(version, signal),

      staleTime: 15 * 60 * 1_000,
      gcTime: 24 * 60 * 60 * 1_000,
      retry: 2,
    }),

  /**
   * Returns the query configuration for the complete DeepSWE changelog.
   *
   * @returns TanStack Query options for the changelog.
   */
  getChangelog: () =>
    queryOptions({
      queryKey: deepSweQueryKeys.changelog(),
      queryFn: ({ signal }) =>
        request<DeepSweChangelog>(DEEP_SWE_CHANGELOG_URL, {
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
