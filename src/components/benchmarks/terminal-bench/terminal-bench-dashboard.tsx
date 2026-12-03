import {
  CostLeaderboardDashboard,
  type CostLeaderboardDashboardProps,
} from "@/components/benchmarks/cost-leaderboard-dashboard";

/**
 * Displays Terminal-Bench 4.1 accuracy and average benchmark cost per trial.
 * @param props - Published snapshot and optional Grok Build catalog.
 * @returns The Terminal-Bench chart, configuration filters, and ranking.
 */
export const TerminalBenchDashboard = (
  props: CostLeaderboardDashboardProps,
) => (
  <CostLeaderboardDashboard
    {...props}
    costLabel="Avg. cost per trial"
    description="Accuracy is the share of trials that pass automated checks across 66 command-line tasks. Cost is total reported USD divided by trial count."
    id="terminal-bench"
    name="Terminal-Bench 4.1"
    sampleLabel="Trials"
    scoreLabel="Accuracy"
  />
);
