import {
  CostLeaderboardDashboard,
  type CostLeaderboardDashboardProps,
} from "@/components/benchmarks/cost-leaderboard-dashboard";

/**
 * Displays native Ramp SWE-Bench v2.1 resolved rates and mean task costs.
 * @param props - Aggregated native results and optional Cursor catalog.
 * @returns The Ramp SWE-Bench chart, configuration filters, and ranking.
 */
export const RampSweBenchDashboard = (props: CostLeaderboardDashboardProps) => (
  <CostLeaderboardDashboard
    {...props}
    costLabel="Avg. cost per task"
    description="Share of completed tasks resolved, including failed attempts in the total. Cost is API-equivalent USD averaged over completed tasks with a reported price."
    id="ramp-swe-bench"
    name="Ramp SWE-Bench v2.1"
    sampleLabel="Completed tasks"
    scoreLabel="Resolved rate"
    sourceUrl="https://labs.ramp.com/swebench"
  />
);
