# Agent Model Guide

Agent Model Guide helps you choose a model for Grok Build by putting its model
catalog and pricing alongside five coding benchmarks. The app helps you answer
three questions.

- Which high-performing models are available in Grok Build?
- How does each model perform across benchmark versions and reasoning efforts?
- Which models provide the best balance of score and benchmark resource use?

Agent Model Guide is an independent comparison tool.

[Picks](/) opens the Grok Build shortlist. It groups all qualifying model
configurations by benchmark, highest score first, and shows coverage for sources outside the freshness
window or with run dates only. [Benchmarks](/benchmarks) opens Terminal-Bench 4.1
and provides access to all five dashboards.

## Data sources

### Terminal-Bench 4.1

[Terminal-Bench](https://www.tbench.ai/) is the default dashboard. It loads
Harbor's public leaderboard directly from the browser. Accuracy is the share of
trials that pass automated checks across 66 command-line tasks. Cost is reported
total USD divided by the number of trials. Model, harness, and reasoning effort
identify each configuration. [Terminal-Bench 4.1 release notes](https://github.com/harbor-framework/terminal-bench/releases/tag/v4.1.0)

### AI Coding Daily

[AI Coding Daily](https://aicodingdaily.com/leaderboard) publishes frequent
coding evaluations. The browser reads the same-origin `/api/ai-coding-daily`
endpoint. The server calls the public `query-leaderboard` MCP tool with a fixed
query. The ranking uses published points out of 100 from repeated coding tasks
graded with hidden tests and rubrics, with deductions for inconsistent results.
The chart uses the percentage of that maximum and the reported average API
cost in USD per prompt. [AI Coding Daily methodology](https://aicodingdaily.com/article/llm-coding-leaderboard-my-methodology-and-scoring-formulas)

### Ramp SWE-Bench

[Ramp SWE-Bench](https://labs.ramp.com/swebench) publishes native-harness
results for real Ramp backend tasks. Model judges compare agent patches with
engineer-reviewed changes merged at Ramp. The app loads the v2.1 data export,
using gzip when supported, and aggregates outcomes by model, effort, and harness.
The score uses resolved tasks divided by completed tasks, including failures.
Average API-equivalent cost uses the completed tasks with a reported price.

### DeepSWE

[DeepSWE](https://deepswe.datacurve.ai/) is a software-engineering benchmark
from Datacurve. It evaluates coding agents on original, long-running engineering
tasks across multiple repositories and languages.

Agent Model Guide uses the DeepSWE leaderboard data for:

- Pass@1 performance scores and confidence intervals
- Average cost per completed benchmark task
- Average output-token usage
- Average agent steps
- Model configurations and reasoning-effort levels
- Benchmark versions such as `v1` and `v1.1`

DeepSWE uses the same mini-swe-agent harness for every model. Behavioral tests
determine whether an attempt passes. The reported task cost is specific to the
benchmark. [DeepSWE methodology](https://deepswe.datacurve.ai/blog/deepswe)

Leaderboard data:

- [DeepSWE v1.1 live leaderboard JSON](https://deepswe.datacurve.ai/artifacts/v1.1/leaderboard-live.json)
- [DeepSWE v1 live leaderboard JSON](https://deepswe.datacurve.ai/artifacts/v1/leaderboard-live.json)

### FrontierCode

[FrontierCode](https://cognition.com/frontiercode) grades patches for
maintainer-designed tasks using tests and a weighted mergeability rubric.
Missing a blocking criterion earns zero. Agent Model Guide loads three published
leaderboard documents:

- [FrontierCode 2.0 leaderboard JSON](https://cognition.com/data/frontier-code-2.0/data.json)
- [FrontierCode 1.1 leaderboard JSON](https://cognition.com/data/frontier-code-1.1/data.json)
- [FrontierCode 1.0 leaderboard JSON](https://cognition.com/data/frontier-code/data.json)

The dashboard requests and caches each version independently. It defaults to
`v2.0` and its Main subset. The archived `v1.1` and `v1` versions also offer
an Extended subset.

FrontierCode fields are mapped as follows:

| FrontierCode field | Dashboard meaning     |
| ------------------ | --------------------- |
| `new_score`        | FrontierCode score    |
| `correct`          | Pass rate             |
| `cost`             | Benchmark cost in USD when reported |
| `flagged_rate`     | Optional flagged rate |

FrontierCode scores and DeepSWE Pass@1 scores are different benchmark
measures. They should be compared within their own dashboard, not treated as
the same metric.

### Grok Build models and pricing

[Grok Build's Models & Pricing documentation](https://docs.grok.com/build/agents-window/models-and-pricing)
is the current source for model availability and per-token pricing.

The app reads the following catalog details:

- Model names and providers
- Input-token prices per million tokens
- Cache-write and cache-read prices per million tokens
- Output-token prices per million tokens
- Included and third-party model availability

Current subscriptions provide a weekly usage pool for included models.
Eligible plans bill third-party models separately. Published rates can differ
for input, cache reads, cache writes, and output.

## How the data is combined

Benchmarks and the Grok Build catalog can format the same model name
differently. For example, `gemini-3-1-pro-preview` matches `Gemini 3.1 Pro`.

The app matches benchmark results to the catalog in these steps:

1. Fetches the selected benchmark data.
2. Fetches and parses the Grok Build model-pricing documentation.
3. Normalizes capitalization, punctuation, spacing, and version separators.
4. Tries an exact normalized match.
5. Applies explicit aliases for known naming differences.
6. Tries a token-order match while preserving model-version order.
7. Rejects ambiguous matches instead of guessing.

Matched rows get Grok Build catalog metadata. The full leaderboard includes
unmatched models.

## Filters and visualizations

### Navigation and filters

Each benchmark has its own source history, comparison chart, and ranking.
The URL stores the benchmark, version, subset, Grok Build preset, efficiency
filter, and ranking detail. For example, this link opens [FrontierCode v2.0
Main with the shortlist filters](/benchmarks/frontier-code?version=v2.0&subset=main&models=grok&efficient=1&detail=all).
Configuration edits, Clear, chart controls, and ranking sort are local.
The [dashboard parity baseline](docs/dashboard-baseline.json) records the raw
scores and costs used to verify the refactor.

DeepSWE has `v1` and `v1.1` version controls. FrontierCode adds `v2.0` and
shows a subset control for `v1` and `v1.1`.

The configuration menu supports individual models and reasoning-effort levels.
The **Grok Build models** action reapplies every catalog match. **Select all**
clears that preset and any local exclusions. **More efficient models** hides a
configuration only when another selected model has a strictly lower observed
cost and an equal or higher score. Equal-cost configurations and rows with
missing cost remain eligible.

### DeepSWE efficiency chart

The efficiency chart plots DeepSWE score against one of these metrics:

- Average cost per task
- Average output tokens
- Average agent steps

Configurations belonging to the same model can be connected or shown as
independent points. Pointer and keyboard focus reveal formatted guides and a
TanStack Charts tooltip; click, Enter, or Space pins the detail, while Escape
or the tooltip action dismisses it. Changing the benchmark version resets chart
focus while preserving the selected efficiency metric.

### FrontierCode comparison chart

The FrontierCode chart plots `new_score × 100` on the vertical axis as
**FrontierCode score** and benchmark cost on the horizontal axis. Higher scores
appear farther up, and lower costs appear on the right. The `most efficient ↗`
cue identifies the upper-right direction. Reasoning-effort configurations
belonging to the same model use the same chart interaction and optional line
behavior as DeepSWE.

### Performance ranking tables

The performance ranking tables use the same filtered configurations and
benchmark version as the efficiency charts. Every column header is a keyboard-
accessible sort control with a visible direction indicator. Sorting is limited
to one column, always has an active direction, and starts with benchmark score
descending. Model and harness begin ascending; numeric columns begin descending.

The configuration-detail control provides two views:

- **Best** — shows the highest available reasoning-effort configuration for
  each selected model. Pass@1 breaks ties at the same effort level.
- **All configurations** — shows every selected configuration.

Cost efficiency is calculated as:

```text
(Pass@1 × 100) ÷ average DeepSWE task cost
```

For example, a configuration with 80% Pass@1 and an average benchmark cost of
$2 scores 40 Pass@1 points per dollar. Configurations without usable numeric
data remain last in either sort direction.

Each DeepSWE row shows the model and effort, Pass@1 with its confidence
interval, average benchmark cost, cost efficiency, average output tokens, and
average agent steps. The table has no separate model or benchmark-version
filter, which keeps both visualizations in sync. Score bars use a consistent 0–100 scale. On small screens, the bar spans the row
below the model and configuration, with cost displayed underneath.

The cost-efficiency score uses DeepSWE's observed benchmark cost. It is not an
estimate of the cost of running the model in Grok Build.

FrontierCode's table does not show confidence intervals because the source does
not provide confidence bounds. Its Best view selects the configuration with the
highest `new_score` for each model, using reasoning effort as a tie-breaker. Its
sortable columns show model and effort, FrontierCode score, pass rate, average
benchmark cost, cost efficiency, harness, and flagged rate when available.

## Tech stack

- [Vite](https://vite.dev/) and React
- TypeScript
- [TanStack Query](https://tanstack.com/query/latest) for fetching, caching, and
  request cancellation
- [TanStack Charts](https://tanstack.com/charts/latest) for the efficiency charts
- [TanStack Table](https://tanstack.com/table/latest) for sortable ranking tables
- [shadcn/ui](https://ui.shadcn.com/) components
- Tailwind CSS
- Vercel for deployment

## Source organization

```text
src/components/
├── ui/                         # Context-free shadcn components only
├── logo-mark.tsx
└── benchmarks/
    ├── deep-swe/               # Dashboard, efficiency adapter, and ranking
    ├── frontier-code/          # Dashboard, efficiency adapter, and ranking
    ├── filters/                # Shared benchmark filters
    ├── efficiency/             # Shared chart and model context menu
    ├── ranking/                # Shared table, controls, score axis, and bars
    └── benchmark-changelog.tsx
```

Benchmark-specific components prepare data and compose the shared benchmark UI.
Custom application components stay outside `ui/`, even when multiple views reuse
them. Benchmark-specific files retain their `deep-swe-` or `frontier-code-`
prefixes so their ownership is clear in imports and editor tabs.

State and event handlers live in the components that consume them. Shared pure
grouping and ranking calculations live in
`src/utils/performance-ranking.ts`; provider palettes and stable model colors
live in `src/utils/model-colors.ts`. Benchmark parsing and formatting remain in
their domain utilities under `src/utils/`.

`src/pages/picks.tsx` and `src/pages/benchmarks.tsx` compose the two views. Data fetching lives in
`src/services/`, and shared data contracts and constants live in
`src/types-and-constants/`.

## Running locally

Requirements:

- A recent Node.js LTS release
- npm, pnpm, yarn, or another compatible package manager

Using npm:

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
```

Then preview it locally:

```bash
npm run preview
```

## Proxies and deployment

The application fetches data from domains that differ from the app's origin.
Direct browser requests can be blocked by CORS, so the app uses same-origin
proxy routes:

| Local route        | Upstream source                  |
| ------------------ | -------------------------------- |
| `/grok-build-docs/models-and-pricing.md` | `https://docs.grok.com/build/agents-window/models-and-pricing.md` |
| `/deep-swe/*`      | `https://deepswe.datacurve.ai/*` |
| `/frontier-code/*` | `https://cognition.com/*`        |
| `/api/ai-coding-daily` | `https://aicodingdaily.com/mcp/leaderboard` via a Vercel Function |
| `/ramp-swe-bench/results.csv.gz` | `https://labs.ramp.com/swebench/v2/data/v21/results.csv.gz` |
| `/ramp-swe-bench/results.csv` | `https://labs.ramp.com/swebench/v2/data/v21/results.csv` |

Harbor's Terminal-Bench endpoint supports direct cross-origin requests.

Vite serves the AI Coding Daily endpoint locally with the same handler Vercel
uses in production. The handler sends its own request to the public MCP tool.

Vite's `server.proxy` only applies to the development server. A production
deployment needs equivalent Vercel rewrites or serverless proxy endpoints.

The Vite development proxy strips the local `/frontier-code` prefix and forwards
the request to `https://cognition.com`. Vercel rewrites the three leaderboard
routes and the changelog page route to their corresponding Cognition URLs.

Keep the browser-facing paths stable so the service layer works in both local
development and production.

## Data freshness and limitations

Picks requires a publisher update date tied to the displayed benchmark version.
The window starts after the viewer’s local calendar day one month ago and ends
today. The cutoff clamps to the previous month’s last day when needed.
Terminal-Bench uses Harbor’s 4.1 snapshot update, DeepSWE uses the v1.1
artifact date, and FrontierCode uses the latest results change in the verified
v2.0 changelog. AI Coding Daily and Ramp SWE-Bench appear in coverage, with
their latest run dates available on demand.

- Grok Build can update the headings, pricing formats, and URLs in its model
  documentation.
- DeepSWE leaderboard files can add models, configurations, fields, or benchmark
  versions.
- Model matching is conservative. A newly renamed model can remain unmatched
  until its normalization or alias is updated.
- DeepSWE measures performance and cost with its own benchmark harness.
- DeepSWE average task cost describes benchmark runs. Actual Grok Build usage varies
  with prompt size, cached tokens, generated output, tools, reasoning effort,
  context length, plan rules, and pricing changes.
- Grok Build's per-token prices describe platform rates. DeepSWE reports the
  observed cost of its benchmark runs.
- FrontierCode score and pass-rate values come from Cognition's published
  benchmark data and can change when the upstream document changes.

The UI reports each data source independently. If one source fails, the status
control identifies it and allows a separate retry.

## Project goal

Agent Model Guide helps you find a model available in Grok Build that fits your
workload, reasoning needs, and budget.

## Attribution

All benchmark results and methodology belong to
[Datacurve/DeepSWE](https://deepswe.datacurve.ai/). Model availability, pricing,
and plan details belong to
[Grok Build](https://docs.grok.com/build/agents-window/models-and-pricing). Model names and trademarks
belong to their respective owners. FrontierCode data and methodology belong to
[Cognition](https://cognition.com/).
