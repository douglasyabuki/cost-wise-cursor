import { queryOptions } from "@tanstack/react-query";

import type { GrokBuildModelPrice } from "@/types-and-constants/grok-build";
import { request } from "@/utils/api";
import { parseGrokBuildModelPrices } from "@/utils/grok-build-model-prices";

const GROK_BUILD_QUERY_ROOT = ["grok-build"] as const;
const GROK_BUILD_MODEL_PRICES_URL = "/grok-build-docs/models-and-pricing.md";

/**
 * Parses the model-pricing Markdown response from the Grok Build docs.
 *
 * @param response - Successful HTTP response containing Markdown.
 * @returns Grok Build model prices extracted from the Markdown pricing sections.
 */
const parseModelPricesResponse = async (
  response: Response,
): Promise<GrokBuildModelPrice[]> => {
  const markdown = await response.text();

  return parseGrokBuildModelPrices(markdown);
};

/**
 * Query keys used by Grok Build-related TanStack Query operations.
 */
export const grokBuildQueryKeys = {
  all: GROK_BUILD_QUERY_ROOT,

  /**
   * Returns the query key for Grok Build model prices.
   *
   * @returns Stable TanStack Query key.
   */
  modelPrices: () => [...GROK_BUILD_QUERY_ROOT, "model-prices"] as const,
} as const;

/**
 * Provides TanStack Query configurations for Grok Build data.
 */
export const GrokBuildService = {
  /**
   * Returns the query configuration for Grok Build model prices.
   *
   * TanStack Query passes its AbortSignal to the request function,
   * allowing requests to be cancelled when the query becomes obsolete
   * or when `queryClient.cancelQueries()` is called.
   *
   * @returns TanStack Query options for Grok Build model prices.
   */
  getModelPrices: () =>
    queryOptions({
      queryKey: grokBuildQueryKeys.modelPrices(),

      queryFn: ({ signal }) =>
        request<GrokBuildModelPrice[]>(GROK_BUILD_MODEL_PRICES_URL, {
          signal,
          parse: parseModelPricesResponse,
        }),

      // Grok Build pricing is unlikely to change frequently.
      staleTime: 60 * 60 * 1_000,

      // Keep unused cached data for 24 hours.
      gcTime: 24 * 60 * 60 * 1_000,

      retry: 2,
      retryOnMount: false,
    }),
} as const;
