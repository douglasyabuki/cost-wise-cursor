/** Identifies whether Grok Build lists a model as included or third-party. */
export type GrokBuildUsagePool = "included-models" | "third-party-models";

/**
 * Catalog entry with the provider, pricing group, and rates per million tokens.
 * Model links and cache rates are nullable when the source omits them.
 */
export interface GrokBuildModelPrice {
  model: string;
  modelUrl: string | null;
  provider: string;
  usagePool: GrokBuildUsagePool;
  inputPerMillion: number;
  cacheWritePerMillion: number | null;
  cacheReadPerMillion: number | null;
  outputPerMillion: number;
}
