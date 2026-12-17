# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Read first

- `AGENTS.md` — role setup and standing rules (written for the opencode agents; the rules apply to any agent).
- `docs/handover/Imad-project-context.md` — single source of truth: locked decisions, infrastructure, outstanding items. Do not revisit a locked decision without a documented reason.
- The latest `docs/handover/HO-*.md` files — the running record of what changed, what is staged, and what is still waiting on Malachy (the owner). The project context doc can lag behind them.

## What this repo is

Lead-capture site for IMAD Consulting. Two deployable parts plus tests:

- `malachy-portfolio/` — custom WordPress theme (no page builder, no ACF). The live product.
- `imad-automation/` — small FastAPI service (`app/main.py`) at `api.imadconsulting.co.uk`: `/api/leads` (form intake, gated by `IMAD_FORM_SECRET`), `/r/{source}` (click logging + UTM redirect), `/internal/*` (admin-key gated), `/healthz`. Uses the shared `openagile_postgres` instance (schema in `migrations/001_init.sql`) and sends Telegram notifications. It replaces n8n, which was removed on purpose.
- `tests/` — Node unit tests and Playwright visual/behaviour specs.

The repo root also holds many untracked screenshots, zips, and scratch files from earlier sessions. Ignore them. `db-data/` and `wp-data/` are container volumes. Never edit or commit them.

## Environments

| | Where | How code gets there |
|---|---|---|
| Staging | `imadconsult.zubbystudio.site`, Docker on the VPS (`docker-compose.yml`: `malachy-wp`, `malachy-db`, `imad-automation` behind Traefik) | Theme is bind-mounted, so a saved file is live on staging at once |
| Production | `imadconsulting.co.uk`, InMotion shared hosting (PHP/MySQL only, no Docker) | Malachy runs `git pull` on the host by hand after a push |

- Staging and production run different theme versions. Before assuming what is live, check `MALACHY_THEME_VERSION` in `functions.php` and `Version:` in `style.css` (bump both together), then curl both sites.
- **This checkout is on the Netcup VPS. It is the directory staging serves.** A saved theme file is a deploy to staging. There is no draft stage.
- Pushing, `docker compose`, and production deploys need Malachy's explicit go-ahead. HO status lines can lag ("NOT pushed" stayed in HO-080 after it shipped). Check `git log origin/main..HEAD` and curl `main.css?ver=` on both sites before you repeat a status claim.
- **Accepted exception to the global `MASTER_CONTEXT.md` "deploy only via GitHub Actions" rule.** This project deploys by hand: staging is a live checkout, `imad-automation` is rebuilt with `docker compose` on the VPS, and production gets a `git pull` on InMotion. Don't add a CI deploy workflow without a ruling from Malachy. See `INFRASTRUCTURE_CONTRACT.md`.
- Locked infrastructure. Don't "fix" any of these:
  - The API uses the `letsencrypt-http` certresolver. Staging uses `cloudflare`. No resolver is named `letsencrypt`.
  - The compose network is `openagile_openagile_network`, set through `name:` + `external: true`.
  - The Postgres host is `openagile_postgres`, not `postgres`.
  - WordPress has its own MySQL (`malachy-db`).

## Commands

```bash
# Unit tests (node:test, zero deps). Covers the Business Checkup scoring in assets/js/business-checkup.js
# Node 22 rejects a bare directory argument: pass the files (or run plain `node --test`).
node --test tests/unit/*.test.js
node --test tests/unit/business-checkup.test.js

# Playwright. baseURL defaults to PRODUCTION (https://imadconsulting.co.uk). Override for staging/local:
VISUAL_BASE_URL=https://imadconsult.zubbystudio.site \
  npx playwright test --config=tests/visual/config/visual.config.ts business-checkup.spec.ts --project=desktop
#   front-page-nav.spec.ts = HO-083 nav/hash acceptance tests (AC1/AC2 desktop only: GSAP is not enqueued for mobile UAs).
#   projects: desktop (1440), tablet (1024), mobile (390). Use -g "<name>" for a single test.
#   For a local WP clone pinned to another canonical host, also set
#   CHECKUP_REWRITE_FROM / CHECKUP_REWRITE_TO (see the header of business-checkup.spec.ts).

npm run visual:capture | visual:interactions | visual:routes | visual:report   # visual baseline tooling

# PHP syntax check on changed theme files
php -l malachy-portfolio/inc/data-seeder.php

# WP-CLI is baked into the staging image (docker/wordpress/Dockerfile, HO-082). PAGER=cat is set
# in the image. The "WP_DEBUG already defined" warning is harmless.
docker exec malachy-wp wp --allow-root help malachy
# Seed CPTs and pages (command registered in inc/data-seeder.php). This WRITES to the staging DB.
docker exec malachy-wp wp --allow-root malachy seed

# Theme zip (output: ../build/malachy-portfolio.zip)
bash malachy-portfolio/bin/build.sh
```

`npm test` is a placeholder that exits 1. Use the commands above.

## Theme architecture

- `functions.php` handles setup, asset enqueueing, and the **Settings → Malachy Portfolio** admin page (contact recipient, portrait URL, GSC token). It then pulls in `inc/`:
  - `post-types.php` / `meta-boxes.php` — CPTs (projects, experience, skills, …) and their meta. Front-page content comes from these CPTs, not from page content.
  - `data-seeder.php` — `Malachy_Seeder`, which creates and updates CPT posts and required pages (thank-you, business-checkup) and flushes rewrites. Production content changes usually need a reseed, so the seeder must stay idempotent (it matches by slug).
  - `contact-handler.php` — one handler shared by **both** the Contact section form and the Discovery Call panel form. It accepts both nonce names (`malachy_nonce` / legacy `discovery_nonce`) and both honeypot names (`website` / `malachy_hp`).
  - `ai-chat-bot.php` — the existing WordPress chatbot. It uses its own Telegram bot, separate from the `@imadlead_bot` used for leads.
- `front-page.php` builds the page from `template-parts/section-*.php`. `template-parts/navigation.php` holds the nav array (items can be `route` or `mobile_only`).
- Page templates: `template-business-checkup.php` (+ `assets/js/business-checkup.js`, which is also `require`d by the unit tests, so keep its CommonJS export), `template-lead-magnet.php`, `template-thank-you.php`.
- JS: GSAP + ScrollTrigger are vendored in `assets/js/vendor/`. Each section's animation lives in `assets/js/animations/<section>.js`, coordinated by `AnimationManager.js`. Styles are mostly in `assets/css/main.css`.
- Lead notification fires Telegram and email independently (`Promise.allSettled`). Never chain them. A failure in the first channel must not drop the lead.

## Known failure pattern

Shared code that was checked against only one of its callers has broken production twice (honeypot name, then nonce name, both in the Discovery form). Before changing any handler, template, or JS shared by more than one form or feature, find and check **every** caller.

## Process rules

- Back every claim about file, repo, or deploy state with raw command output (curl, grep, `git log -S`, WP-CLI). Don't narrate.
- If you deviate from a plan or resolve an ambiguity, say so explicitly and give the reason.
- Treat a production deploy as its own step with its own verification. Passing on staging doesn't mean it is live in production.
- Every finished unit of work gets a handover `docs/handover/HO-NNN-<slug>.md`. Use the existing frontmatter (`type/project/title/date/from/to/status/priority`) and include raw verification output.
- Never retry a rate-limited operation (e.g. Let's Encrypt) before fixing the root cause.
- Secrets belong in `.env` (untracked, mode 600). The tracked `docker-compose.yml` holds only `${VAR}` refs (DB passwords moved in HO-082). Open item: rotate the DB passwords, which are still in git history. The form secret in `contact.js` is public by design (a bot filter).
- If something needs a decision only Malachy can make, stop and say so.
