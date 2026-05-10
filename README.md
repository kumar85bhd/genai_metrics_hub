# GenAI Apps Usage Dashboard

This project is an enterprise-grade metrics aggregation platform for GenAI applications. It simplifies how platform owners track adoption, performance, and reliability across disparate AI services.

## Metrics Integration Specification

To onboard a new application to the dashboard, the application must expose a standardized `/metrics` API endpoint that adheres to the following specification.

### API Contract

**GET** `/metrics`

**Response Format:**
```json
{
  "app_name": "Meeting Assistant",
  "period": {
    "from": "2026-04-01",
    "to": "2026-04-07"
  },
  "metrics": [
    {
      "key": "meetings_recorded",
      "label": "Meetings Recorded",
      "value": 145,
      "type": "usage"
    },
    {
      "key": "errors",
      "label": "Errors",
      "value": 3,
      "type": "reliability"
    }
  ]
}
```

### Standardized Metric Types
- **usage**: Quantitative data representing direct interactions (e.g., queries, uploads).
- **reliability**: System health and error data (e.g., errors, fallbacks).
- **adoption**: Qualitative data representing user commitment (e.g., sessions, agents deployed).
- **performance**: Technical efficiency data (e.g., response time).

### Onboarding Process
1. Implement the `/metrics` API in your application.
2. Register your app in `config/apps.ts` by adding its ID, Name, and Endpoint.
3. Map your metric keys in `config/metrics.ts` to ensure standardized naming and types across the platform.

## Engineering Governance

As the platform evolves, technical decisions, deferred features, and roadmap progression are centralized to preserve engineering context.

### Platform Hardening & Stability

During Phase 2, the platform underwent strict hardening to ensure operational reliability:
- **Centralized Registry:** `config/metrics.ts` is the single source of truth. The SDK and frontend dynamically conform to it.
- **Provider Compliance:** Ingestion automatically rejects payloads missing required metrics, using unsupported metrics, or returning invalid schemas.
- **Health Monitoring:** Dashboard tracks provider health (`healthy`, `degraded`, `offline`) and synchronization timestamps automatically.
- **Observability:** Ingestion processes log structured JSON events (`INGESTION_START`, `INGESTION_SUCCESS`, `INGESTION_FAILURE`) including response times and error reasons.
- **Aggregation Centralization:** All metric grouping and growth calculations live in `services/AggregationService.ts`.

### Roadmap & Decision Tracking

We actively maintain `docs/platform-roadmap.json` as the single source of truth for:
- Implementing lifecycle (Todo -> In Progress -> Implemented)
- Future strategic planning
- Rejected concepts (and why they were rejected)
- Architecture Decision Records (ADRs)

### Current Architecture Decisions

1. **Federated Metrics Ownership**: Each application handles its own metrics.
2. **Platform Owns Aggregation**: The dashboard focuses solely on global tracking and trends.
3. **Plugin-Based Onboarding**: Adding new services requires config changes rather than new hardcoded logic.
4. **Standardized Contract**: Apps adhere to a unified SDK/REST contract to minimize schema drift.

## Data Lifecycle Architecture

To establish scalable and trustworthy metrics, the platform employs a structured **3-Layer Data Strategy**:

### 1. Raw Metrics Storage (Layer 1)
- **Source of Truth:** Found in `metrics_raw`.
- **Properties:** Append-only, immutable, preserves exact provider payload, records ingestion timestamps.
- **Future Dimensions:** Stores unstructured JSON `dimensions` (e.g., hash keys, departments) to support lightweight **Future User Analytics** without storing plain-text PII.

### 2. Aggregated Storage (Layer 2)
- **Derived Authority:** Raw metrics are strictly rolled up into `metrics_daily`, `metrics_weekly`, and `metrics_monthly` by the centralized `AggregationService`.
- **Rule of Thumb:** We never trust provider aggregates; we derive everything from immutable raw data.
- **Aggregation Ownership:** All aggregation, growth formulas, and rollup logic is rigidly controlled centrally. Dashboards and Emails strictly rely on `SummaryService` sharing the same aggregate pool.

### 3. Provider Health History (Layer 3)
- **Monitoring:** Records provider availability, sync response times, and failure counts historically (`provider_health_history`).

## Provider Reliability & Backfill Strategy

Silent data gaps are critical issues for historical trending.
- **Provider Reliability Model (Fresh vs. Stale):** Providers transition dynamically through `healthy`, `degraded`, `offline`, and `stale`. A provider might be "healthy" (responding 200 OK), but if the ingested metrics are older than their expected weekly window, they are flagged as **Stale**.
- **Automated Backfill:** If a provider is inaccessible during a scheduled ingestion window, `scheduler.ts` will calculate missing calendar periods based on the last successful sync and sequentially backfill missing historical data.

## V1 Operational Architecture & Deployment

As part of the V1 production readiness phase, the platform implements robust operational processes.

### 1. Lazy Health Check Architecture
The platform implements a lightweight, non-blocking health check system for applications.
- **Why Lazy?** Standard uptime monitoring involves constant background polling which overwhelms networks and clutters logs.
- **How it Works?** When the dashboard loads, it requests `GET /api/metrics/reachability`. The backend checks a fast in-memory cache map. If the status is stale (older than 15 minutes), an asynchronous `HEAD` (or lightweight `GET`) request is triggered in the background. Duplicate concurrent check requests are debounced using a shared Promise map.
- **Dashboards Are Never Blocked:** UI rendering does not wait for actual reachability pings to complete. Checking statuses are displayed optimistically.

### 2. Database Installation & Update Process
The platform provides a structured `database/` system containing:
- `migrations/`: Sequential SQL definitions.
- `seeds/`: Initial test payloads or default configurations.
- `scripts/`: TypeScript files executing operations.
- `schema/`: Raw schemas for references.

**Scripts:**
- `npm run db:init`: Run migrations and attach seeds on a fresh installation.
- `npm run db:migrate`: Upgrade existing DB safely using tracked schema files.
- `npm run db:seed`: Hydrate local development environments.

### 3. Migration Lifecycle
All database structural changes MUST go through the `schema_migrations` table.
- At runtime, `npm run db:migrate` reads the `<timestamp>_<title>.sql` files in sorted sequence.
- Migrations check `migration_id` in the `schema_migrations` tracker. If it already exists, the migration is cleanly skipped.
- Failed migrations roll back automatically preventing partial schema failures.

### 4. Data Retention Strategy
An operational platform cannot grow unbounded. A retention script (`npm run db:retention`) manages automated data pruning.
- **Raw Metrics (`metrics_raw`)**: 12 months.
- **Aggregated Metrics**: Kept as permanent historical records.
- **Ingestion Logs (`ingestion_runs`)**: 90 days.
- **Health History**: 90 days.

### 5. Ingestion Reliability Model & Idempotency
- **Idempotency Strategy**: The backend employs an `ON CONFLICT (...) DO UPDATE` unique constraint mapping `(app_name, metric_key, provider_period_start, provider_period_end)`. Duplicate runs for the same period overwrite values rather than causing duplication, ensuring perfect parity with provider updates.
- **Tracking & Telemetry (`ingestion_runs`)**: Every ingestion run is issued a `run_id` (UUID). Statuses (`running`, `success`, `failed`), retries, and durations are explicitly logged into PostgreSQL, not just stdout, so platform engineers can debug systemic fetcher issues securely.
- **In-flight Retries**: Temporary network partition failures issue 3 incremental timeout retries automatically prior to logging an ingestion failure.

### 6. Backfill Handling
- The automated `scheduler.ts` routinely calculates gaps between local sync and the present boundary using date-fns.
- Missing periods are dynamically batched, and standard ingestion executes across them with an `is_backfill=true` context telemetry flag.

## Metric Definitions

| Metric | Business Meaning | Calculation Method |
| ------ | ---------------- | ------------------ |
| **Errors** | Total failed operations or runtime errors | Count of tracked errors or fallback failures |
| **Meetings Recorded** | Core usage metric for Meeting Assistant | Count of uploaded meeting recordings |
| **Summaries Generated** | Success metric for summary processing | Count of successful summary outputs |
| **MOM Generated** | Adoption of structured meeting outputs | Count of generated MOM documents |
| **Queries Processed** | Total interaction volume for Optimus Prime | Count of user queries submitted |
| **Unique Sessions** | Depth of user engagement | Count of unique interaction sessions |
| **Fallbacks** | Model reliability indicator | Count of triggered fallback flows |
| **Agents Created** | Creative throughput in Agent Studio | Count of `create` operations |
| **Agents Deployed** | Conversion from creation to production | Count of `deploy` operations |
| **Survey Requests** | Interest in analytical tools | Count of survey creation requests |
| **Insights Generated** | Value extraction from surveys | Count of successful insight operations |
| **PDFs Uploaded** | Content ingestion volume for Mind Map | Count of successful uploads |
| **Mindmaps Generated** | Goal completion for Mind Map | Count of generated mind map diagrams |

## Architecture Principle
The dashboard is built on a **Federated Ownership** model. Applications are responsible for defining and calculating their own business-specific metrics, while the platform provides a unified layer for ingestion, storage, trend analysis, and visualization.
