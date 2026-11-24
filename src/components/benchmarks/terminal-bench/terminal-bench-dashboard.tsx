import {
  CostLeaderboardDashboard,
  type CostLeaderboardDashboardProps,
} from "@/components/benchmarks/cost-leaderboard-dashboard";

/**
 * Displays Terminal-Bench 4.1 accuracy and average benchmark cost per trial.
 * @param props - Published snapshot and optional Cursor catalog.
 * @returns The Terminal-Bench chart, configuration filters, and ranking.
 */
export const TerminalBenchDashboard = (
  props: CostLeaderboardDashboardProps,
) => (
  <CostLeaderboardDashboard
    {...props}
    costLabel="Avg. cost per trial"
    description="Accuracy across published trials. Average cost is the reported total in USD divided by the number of trials."
    id="terminal-bench"
    name="Terminal-Bench 4.1"
    sampleLabel="Trials"
    scoreLabel="Accuracy"
    sourceUrl="https://www.tbench.ai/"
  />
);
