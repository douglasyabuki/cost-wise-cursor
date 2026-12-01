# Cost Wise Cursor

This application helps Cursor users compare available AI models across coding benchmarks, including performance and cost efficiency.

The app combines five coding benchmarks with Cursor's model catalog and pricing
documentation. This makes it easier to answer questions
such as:

- Which high-performing models are available in Cursor?
- How does each model perform across benchmark versions and reasoning efforts?
- How does performance change with reasoning effort?
- Which Cursor models require Max Mode on legacy plans?
- Which models provide the best balance of score and benchmark resource use?

Cost Wise Cursor is an independent comparison tool. It is not affiliated with Cursor,
Datacurve, or any model provider.

## Data sources

### Terminal-Bench 4.1

[Terminal-Bench](https://www.tbench.ai/) is the default dashboard. It loads
Harbor's public Terminal-Bench 4.1 leaderboard directly from the browser and
plots published accuracy against reported total USD divided by the number of
trials. Model, harness, and reasoning effort identify each configuration.

### AI Coding Daily

[AI Coding Daily](https://aicodingdaily.com/leaderboard) publishes frequent
coding evaluations. The browser reads the same-origin `/api/ai-coding-daily`
endpoint. The server calls the public `query-leaderboard` MCP tool with a fixed
query. The ranking uses the published points out of 100.
The chart uses the percentage of that maximum and the reported average API
cost in USD per prompt.

### Ramp SWE-Bench

[Ramp SWE-Bench](https://labs.ramp.com/swebench) publishes native-harness
results for real engineering tasks. The app loads the v2.1 data export, using
gzip when supported, and aggregates outcomes by model, effort, and harness.
The score uses resolved tasks divided by completed tasks, including failures.
Average API-equivalent cost uses the completed tasks with a reported price.

### DeepSWE

[DeepSWE](https://deepswe.datacurve.ai/) is a software-engineering benchmark
from Datacurve. It evaluates coding agents on original, long-running engineering
tasks across multiple repositories and languages.

Cost Wise Cursor uses the DeepSWE leaderboard data for:

- Pass@1 performance scores and confidence intervals
- Average cost per completed benchmark task
- Average output-token usage
- Average agent steps
- Model configurations and reasoning-effort levels
- Benchmark versions such as `v1` and `v1.1`

DeepSWE runs models through a common agent harness so its results are useful for
relative comparisons. The reported task cost is specific to the benchmark and
should not be treated as a forecast of the cost of every Cursor request.

Leaderboard data:

- [DeepSWE v1.1 live leaderboard JSON](https://deepswe.datacurve.ai/artifacts/v1.1/leaderboard-live.json)
- [DeepSWE v1 live leaderboard JSON](https://deepswe.datacurve.ai/artifacts/v1/leaderboard-live.json)

### FrontierCode

[FrontierCode](https://cognition.com/frontiercode) is Cognition's coding-agent
benchmark. Cost Wise Cursor loads three published leaderboard documents:

- [FrontierCode 2.0 leaderboard JSON](https://cognition.com/data/frontier-code-2.0/data.json)
- [FrontierCode 1.1 leaderboard JSON](https://cognition.com/data/frontier-code-1.1/data.json)
- [FrontierCode 1.0 leaderboard JSON](https://cognition.com/data/frontier-code/data.json)

The app requests the documents in parallel through same-origin
`/frontier-code/data/…` routes. The dashboard defaults to `v2.0`, which reports
`Main (132)`. The archived `v1.1` and `v1` versions offer `Main (100)` and
`Extended (150)`. Version and subset selection use the cached data. The ranking
offers Best or All effort levels and sortable column headers.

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

### Cursor models and pricing

[Grok Build's Models & Pricing documentation](https://docs.grok.com/build/agents-window/models-and-pricing)
is the current source for model availability and per-token pricing.

Cost Wise Cursor uses this documentation for:

- Cursor model names and providers
- Input-token prices per million tokens
- Cache-write and cache-read prices per million tokens
- Output-token prices per million tokens
- Included and third-party model availability
- Legacy Max Mode notes when present in the source

Cursor pricing is not a single flat model price. Input, cached input, cache
writes, and output can have different rates. Cursor also separates some models
into different usage pools. Refer to the official documentation before making a
billing decision.

## How the data is combined

Each benchmark and Cursor use different naming formats. For example:

| DeepSWE            | Cursor             |
| ------------------ | ------------------ |
| `gpt-5-6-luna`     | `GPT-5.6 Luna`     |
| `claude-opus-5`    | `Claude Opus 5`    |
| `gemini-3-7-flash` | `Gemini 3.7 Flash` |

The matching pipeline for either benchmark:

1. Fetches the selected benchmark data through its same-origin route.
2. Fetches and parses Cursor's model-pricing documentation.
3. Normalizes capitalization, punctuation, spacing, and version separators.
4. Tries an exact normalized match.
5. Applies explicit aliases for known naming differences.
6. Tries a token-order match while preserving model-version order.
7. Rejects ambiguous matches instead of guessing.

This produces leaderboard rows with optional Cursor metadata. Unmatched models
remain available in the general leaderboard but are excluded by Cursor-only
filters.

## Filters and visualizations

### Benchmark tabs and filters

Terminal-Bench 4.1 opens by default. Each benchmark has its own configuration
filters, source status, comparison chart, and ranking. Changing a version,
subset, model, or configuration updates both visualizations for that benchmark.
Results without reported cost remain eligible for the ranking.

DeepSWE has `v1` and `v1.1` version controls. FrontierCode adds `v2.0` and
shows a subset control for `v1` and `v1.1`.

The configuration menu supports individual models and reasoning-effort levels,
plus these Cursor-specific presets:

- **Cursor models** — matched models whose base configuration is not marked as
  requiring legacy Max Mode.
- **Cursor models [MAX included]** — all matched Cursor models, including models
  marked as requiring legacy Max Mode.

These filters reflect notes parsed from Cursor's documentation. They do not
inspect your Cursor account, plan, or local settings.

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
- **All effort levels** — shows every selected configuration.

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
filter, which keeps both visualizations in sync. The complete column set stays
available on small screens through horizontal scrolling.

The cost-efficiency score uses DeepSWE's observed benchmark cost. It is not an
estimate of the cost of running the model in Cursor.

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
grouping, ranking, and score-axis calculations live in
`src/utils/performance-ranking.ts`; provider palettes and stable model colors
live in `src/utils/model-colors.ts`. Benchmark parsing and formatting remain in
their domain utilities under `src/utils/`.

`src/pages/home.tsx` composes the benchmark tabs. Data fetching lives in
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
| `/cursor-docs/docs/models-and-pricing.md` | `https://docs.grok.com/build/agents-window/models-and-pricing.md` |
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

- Cursor's pricing page is documentation, not a versioned public pricing API.
  Its headings, tables, notes, and URLs can change.
- DeepSWE leaderboard files can add models, configurations, fields, or benchmark
  versions.
- Model matching is conservative. A newly renamed model can remain unmatched
  until its normalization or alias is updated.
- DeepSWE performance and cost are measured with its benchmark harness, not
  Cursor's agent implementation.
- DeepSWE average task cost describes benchmark runs. Actual Cursor usage varies
  with prompt size, cached tokens, generated output, tools, reasoning effort,
  context length, plan rules, and pricing changes.
- Cursor's per-token prices are reference metadata and should not be interpreted
  as the cost DeepSWE observed during its benchmark runs.
- FrontierCode score and pass-rate values come from Cognition's published
  benchmark data and can change when the upstream document changes.
- Max Mode labels are informational. Always check the current Cursor docs and
  your account settings before assuming a model or mode is available.

The UI reports each data source independently. If one source fails, the status
control identifies it and allows a separate retry.

## Project goal

Cost Wise Cursor does not try to declare one model universally best. Its goal
is to make the trade-offs visible so you can filter Cursor-compatible models
and pick the level of performance, cost, and agent usage that fits your work.

## Attribution

All benchmark results and methodology belong to
[Datacurve/DeepSWE](https://deepswe.datacurve.ai/). Model availability, pricing,
and plan details belong to
[Grok Build](https://docs.grok.com/build/agents-window/models-and-pricing). Model names and trademarks
belong to their respective owners. FrontierCode data and methodology belong to
[Cognition](https://cognition.com/).
