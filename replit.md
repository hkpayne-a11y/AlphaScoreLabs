# Alpha Score Labs

## Overview

Alpha Score Labs is a professional web-based performance assessment and peer comparison analytics platform. It enables HR professionals and talent development teams to manage 360-degree assessments, score individuals against skill frameworks, compare performance to peer groups, and generate AI-powered developmental narratives.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/alpha-score-labs)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (zod/v4), drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (narrative generation)
- **Charts**: Recharts

## Architecture

- `lib/api-spec/openapi.yaml` — Single source of truth for all API contracts
- `lib/api-client-react/` — Generated React Query hooks from OpenAPI spec
- `lib/api-zod/` — Generated Zod schemas from OpenAPI spec
- `lib/db/` — Drizzle ORM schema and database connection
- `artifacts/api-server/` — Express backend with all route handlers
- `artifacts/alpha-score-labs/` — React frontend application

## Key Features

1. **Project Management** — Create and manage assessment projects with status tracking
2. **Assessment Management** — Track individuals being assessed with cohort groupings
3. **Skill Framework** — Configurable skill clusters and individual skills with weights and max scores
4. **Scorecard System** — Multiple scorecards per assessment (self, manager, peer, etc.)
5. **Peer Comparison Engine** — Configurable thresholds for Above/Below/On Par classifications
6. **Insight Classification** — Automatic tagging: Hidden Strength, Blind Spot, Aligned, Emerging Differentiator, Development Risk Area
7. **AI Narrative Generation** — OpenAI-powered development summaries incorporating peer comparison classifications
8. **Dashboard** — Summary stats, insight distribution chart, recent activity, top performers

## Database Schema Tables

- `comparison_rule_sets` — Configurable peer comparison logic and thresholds
- `projects` — Assessment projects linking to rule sets
- `assessments` — Individual subjects being assessed, with cohort grouping
- `skill_clusters` — Groupings of related skills
- `skills` — Individual competencies with max scores and weights
- `scorecards` — Assessment forms completed by an assessor
- `skill_scores` — Individual skill ratings within a scorecard (with computed insight tags)
- `activity_log` — Audit trail of platform activity

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Peer Comparison Logic

When a scorecard is viewed, the system computes peer group averages by cohort (same project + cohort field). If the individual's score exceeds the group average by more than the positive variance threshold, it's classified as "Above Group Average" with a "Hidden Strength" tag. Below the negative threshold is "Blind Spot". Within the tolerance band is "Aligned". These classifications apply at skill, cluster, and overall score levels per the configured rule set.
