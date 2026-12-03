import {
  CostLeaderboardDashboard,
  type CostLeaderboardDashboardProps,
} from "@/components/benchmarks/cost-leaderboard-dashboard";

/**
 * Displays native Ramp SWE-Bench v2.1 resolved rates and mean task costs.
 * @param props - Aggregated native results and optional Grok Build catalog.
 * @returns The Ramp SWE-Bench chart, configuration filters, and ranking.
 */
export const RampSweBenchDashboard = (props: CostLeaderboardDashboardProps) => (
  <CostLeaderboardDashboard
    {...props}
    costLabel="Avg. cost per task"
    description="Model judges compare native agents’ patches with changes merged at Ramp. The score is the share of completed tasks resolved, counting failures in the total. Cost is mean API-equivalent USD per priced, completed task."
    id="ramp-swe-bench"
    name="Ramp SWE-Bench v2.1"
    sampleLabel="Completed tasks"
    scoreLabel="Resolved rate"
  />
);
