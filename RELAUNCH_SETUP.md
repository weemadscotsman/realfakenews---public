# Real Fake News Network — Autonomous Relaunch Setup Guide

## Architecture Summary
- **Primary AI**: NVIDIA NIM 3-Role Newsroom (`https://integrate.api.nvidia.com/v1`) with **multi-key round-robin pooling** across ALL agents & functions (automatic retry across keys on `429/401/403`).
  - **Writers Lane** (`writer`): `nvidia/nemotron-3.5-lightning-30b-a3b` (~0.3–1.5s, `enable_thinking=false`)
  - **Critics / Tea Circle Lane** (`critic`): `nvidia/nemotron-3.5-super-vl-120b-a12b` (~1.3s JSON, `enable_thinking=false`; `thinkingmachines/inkling-2-mini` moved to fallback because it timed out on large batched JSON)
  - **Editors / Canon Memory Lane** (`editor`): `nvidia/nemotron-3.5-super-vl-120b-a12b` (~0.5–1.3s, `enable_thinking=false`)
  - **Pre-publish safety review** (`safety`): reads the full text of every story, comment, debate, ad pitch, theme and canon update. It fails closed: a timeout, bad answer, missing key or switched-off guard means nothing is published and the last good edition stays up. Flagged stories are left out; if fewer than half pass, the edition is held.
  - **Verified fallback pool**: `nvidia/nemotron-3.5-super-vl-120b-a12b`, `nvidia/nemotron-3.5-lightning-30b-a3b`, `thinkingmachines/inkling-2-mini`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`.
- **Fallback AI**: DeepSeek (`DEEPSEEK_API_KEY`) when NIM is unconfigured or unavailable
- **Primary Storage**: Netlify Blobs (`rfnn-newsroom` store) — zero DB setup required
  - Dev/test fallback: `.local-newsroom-store/` (gitignored)
  - Optional Postgres mirror: run `supabase-schema-v5-newsroom.sql` and set `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
- **Promo Inventory**: 19 live HTTP-200 verified destinations in `netlify/functions/data/promos.json` (sourced from your DreamForge/Eddie book `links.xhtml`; dead 404 Amazon Appstore links and unverified search links excluded).
- **Schedules** (already declared in `netlify.toml`):
  - `newsroom-morning` — `0 6 * * *` (06:00 GMT)
  - `newsroom-evening` — `0 18 * * *` (18:00 GMT)

---

## How an edition is published
1. `newsroom-morning` / `newsroom-evening` create one job per slot, for example `morning-2026-12-28`, then exit.
2. `newsroom-worker-background` (15 minute limit) claims the job, writes the edition, has it reviewed and publishes it.
3. Creating `edition:<id>` in Netlify Blobs is the single commit point. A duplicate run adopts the existing edition.
4. On failure the worker throws, so Netlify retries it after one minute and again two minutes later.
5. The finished job record is the receipt: `GET newsroom-cycle?job=morning-2026-12-28` with the admin secret.

Test it offline with `npx tsx scripts/verify-newsroom.ts` (no keys needed), and against the real models with
`npx tsx scripts/verify-live-nim.ts --env-file .env` (publishes nothing).

---

## 1. Set Netlify Environment Variables
In **Netlify Dashboard → Site configuration → Environment variables**, add:

| Variable | Required? | Purpose |
|---|---|---|
| `NVIDIA_NIM_API_KEY` (or `NVIDIA_API_KEY`) | Yes (recommended) | Primary key from https://build.nvidia.com |
| `NVIDIA_NIM_WRITER_API_KEY` | Optional | Separate key for the Writers lane (`NVIDIA_API_KEY_COUNCIL1` also supported) |
| `NVIDIA_NIM_CRITIC_API_KEY` | Optional | Separate key for the Critics / Tea Circle lane (`NVIDIA_API_KEY_COUNCIL2` also supported) |
| `NVIDIA_NIM_EDITOR_API_KEY` | Optional | Separate key for the Editors / Canon Memory lane (`NVIDIA_API_KEY_COUNCIL3` also supported) |
| `NVIDIA_NIM_SAFETY_API_KEY` | Optional | Separate key for the Safety Gate lane (`NVIDIA_API_KEY_COUNCIL4` also supported) |
| `NVIDIA_NIM_ENABLE_SAFETY_GUARD` | Leave unset | Setting it to `false` stops all publishing |
| `NEWSROOM_WRITER_CONCURRENCY` | Optional (`3` default) | Max parallel writer calls (1–5) for free-tier RPM hygiene |
| `NEWSROOM_MIN_GAP_MS` | Optional (`250` default) | Stagger delay (ms) between writer launches |
| `NEWSROOM_ADMIN_SECRET` | Yes, for manual runs | Without it, manual runs, receipts and `?probe=1` are refused. The schedule works without it |
| `DEEPSEEK_API_KEY` | Optional | Fallback provider if NIM is unavailable |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Optional | Postgres mirror |

> **Important:** Never put AI API keys in `VITE_*` variables — keep them server-side only.

---

## 2. Post-Deploy Verification Checklist
1. **Verify live model inference across all 4 lanes (not just `/models`):**
   ```bash
   curl -H "x-newsroom-secret: YOUR_NEWSROOM_ADMIN_SECRET" \
     "https://realfakenewz.netlify.app/.netlify/functions/check-api-status?probe=1"
   ```
   Confirm `nvidiaNim.status` is `"VERIFIED LIVE (all lanes)"` (or check which fallback model resolved), `safetyGuard.enabled === true`, `promos.activeCount === 19`, `promos.placeholderUrlsCount === 0`, and `storage.backend === "netlify-blobs"`.
2. **Trigger your first live edition** (answers 202 straight away; allow a few minutes):
   ```bash
   curl -X POST https://realfakenewz.netlify.app/.netlify/functions/newsroom-cycle \
     -H "Content-Type: application/json" \
     -H "x-newsroom-secret: YOUR_NEWSROOM_ADMIN_SECRET" \
     -d '{"edition":"morning"}'
   ```
3. **Check the receipt, then the published edition:**
   ```bash
   curl -H "x-newsroom-secret: YOUR_NEWSROOM_ADMIN_SECRET" \
     "https://realfakenewz.netlify.app/.netlify/functions/newsroom-cycle?job=morning-YYYY-MM-DD"
   curl "https://realfakenewz.netlify.app/.netlify/functions/get-latest-edition?includeCanon=1"
   ```
4. **Monitor promo click conversion rates:**
   ```bash
   curl "https://realfakenewz.netlify.app/.netlify/functions/promo-click?stats=1"
   ```
