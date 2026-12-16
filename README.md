# KafeIn

A decision-support app for spent coffee grounds (SCG). Photograph a batch, describe it, and get ranked reuse recommendations across three scored pathways, backed by a transparent rule-based scoring engine and published references. Recommendations, photos and accounts are stored in SQLite through Drizzle ORM.

## Setup

```sh
pnpm install
cp .env.example .env      # Windows: copy .env.example .env
pnpm db:push              # create the SQLite tables
pnpm dev
```

The first time you open the app you will be asked to log in. Create an account from the login screen. The first account becomes the administrator; on an existing database, the oldest account is promoted automatically if no administrator exists.

### Environment

| Variable                                   | Purpose                                                                                                    |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                             | SQLite file used by Drizzle (default `local.db`).                                                          |
| `ROBOFLOW_API_KEY`                         | Optional private API key for the Roboflow SCG workflow.                                                    |
| `ROBOFLOW_WORKFLOW_URL`                    | Roboflow workflow endpoint (defaults to the configured SCG workflow in `.env.example`).                    |
| `CV_SERVICE_URL`                           | Optional alternative YOLO inference service used by the photo analysis step.                               |
| `CV_MODEL_NAME`                            | Label shown in the UI (defaults to `Roboflow SCG Workflow` when its API key is set, otherwise `YOLOv26m`). |
| `CV_CONFIDENCE`, `CV_IOU`, `CV_IMAGE_SIZE` | Inference thresholds/size forwarded to the CV service.                                                     |
| `CV_CACHE_TTL_SECONDS`                     | How long identical photos reuse a cached detection result.                                                 |

## Features

- **Accounts** — register, log in, change username/password, delete account, log out. Passwords are hashed with bcrypt; sessions are stored as hashed tokens in an httpOnly cookie. Accounts are either regular users or administrators.
- **Recommend** — three-step flow (photo → details → results) with the SCG reuse scoring engine. Photos are resized in the browser before upload. The SCG amount is optional; when it is blank, recipes and usage steps use a 250 g reference batch.
- **Photo analysis** — optional Roboflow workflow or YOLO endpoint checks that the photo shows spent coffee grounds before it is accepted, then pre-fills contamination and material fields. Pre-filled options are marked **From photo** and can always be changed. Results are cached per image, and the photo step can be skipped for manual entry.
- **Image database & recommendation database** — photos and recommendation payloads are persisted in SQLite per account.
- **History** — search, open and delete saved recommendations; each record replays its inputs, scores and attached photo, and reports include practical usage steps.
- **Dataset management (admin)** — curate saved photos as Wet SCG / Dry SCG / Mold, assign train/validation/test splits, and export a CSV or JSON training manifest. Roboflow is used only for the optional photo check; dataset import is not connected yet.
- **Database management (admin)** — inspect row counts and file size, change account roles, run a SQLite integrity check, and export per-table CSV snapshots without password hashes or image payloads.
- **Help & user guide** — one page (`/help`) covering the workflow, plain-language result explainer, field reference, roles, thresholds, glossary, FAQ and troubleshooting, with a **Print / Save PDF** button for a clean printable guide. The old `/guide` address redirects here.

### Scoring thresholds

Thresholds live in `src/lib/recommend/thresholds.ts` so the engine, classifier and UI stay consistent:

- **High** suitability: score ≥ 75.
- **Moderate** suitability: 45–74.
- **Low** suitability: below 45.
- A photo class is accepted at ≥ 35% confidence and only affects scoring at ≥ 40%.
- A blank SCG amount falls back to a 250 g reference batch for recipes and labels.

### CV service contract

When `ROBOFLOW_API_KEY` is set, the app sends the image directly to the configured Roboflow workflow using the Authorization bearer header and base64 image input. Otherwise, when `CV_SERVICE_URL` is set, it calls `POST {CV_SERVICE_URL}/predict` with:

```json
{ "image": "data:image/jpeg;base64,...", "confidence": 0.35, "iou": 0.45, "imgsz": 640 }
```

It expects one of `{ "detections": [...] }`, `{ "results": [...] }` or a bare array. Each detection needs `label` (or `class`) and `confidence`, plus an optional `box`/`bbox` of `[x1, y1, x2, y2]`. The model weights are not part of this repository.

## Scripts

```sh
pnpm dev          # development server
pnpm build        # production build
pnpm check        # svelte-check
pnpm db:push      # sync the Drizzle schema to SQLite
pnpm db:studio    # browse the database
```
