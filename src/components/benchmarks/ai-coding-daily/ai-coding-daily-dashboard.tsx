import {
  CostLeaderboardDashboard,
  type CostLeaderboardDashboardProps,
} from "@/components/benchmarks/cost-leaderboard-dashboard";
import { AI_CODING_DAILY_MAXIMUM_SCORE } from "@/utils/ai-coding-daily";

const formatScore = (fraction: number): string =>
  `${(fraction * AI_CODING_DAILY_MAXIMUM_SCORE).toFixed(2)} / ${AI_CODING_DAILY_MAXIMUM_SCORE}`;

/**
 * Displays AI Coding Daily's overall score and average cost per prompt.
 * @param props - Published snapshot and optional Grok Build catalog.
 * @returns The AI Coding Daily chart, configuration filters, and ranking.
 */
export const AiCodingDailyDashboard = (
  props: CostLeaderboardDashboardProps,
) => (
  <CostLeaderboardDashboard
    {...props}
    costLabel="Avg. cost per prompt"
    description={`Hidden tests and rubrics grade repeated coding tasks in existing repositories. The score is out of ${AI_CODING_DAILY_MAXIMUM_SCORE}, with deductions for inconsistent results. Cost is mean API spend per prompt.`}
    formatScore={formatScore}
    id="ai-coding-daily"
    name="AI Coding Daily"
    rankingScoreLabel="Overall points"
    scoreLabel={`Score (% of ${AI_CODING_DAILY_MAXIMUM_SCORE} points)`}
  />
);
