# Walkaround Handover — Claude Code as incoming coordinator

> **Errata (HO-081 §B2):** §4.5 and §5 Q3 are wrong about `IMAD_ANTHROPIC_API_KEY`, `IMAD_FORM_SECRET` and `IMAD_ADMIN_API_KEY` being literal in the tracked compose. They are `${VAR}` refs. Only the three DB passwords were literal.

**Date:** 2026-12-15  **From:** OpenCode (outgoing session)  **To:** Claude Code (coordinator from here)  **Repo:** `/home/zubbyik/wordpress_project`  **Branch:** `main`

**Purpose of this document.** You are the new entrant coordinating this project.
This is a walkaround: (1) where you actually are, (2) what to read, (3) the
ground truth as of today, (4) a reconciliation of `INFRASTRUCTURE_CONTRACT.md`
— **what the global/estate rules expect vs what this project actually requires**
— with a verdict and recommended action on each finding, and (5) the open
decisions that only Malachy can make. Do not treat the contract's "violations"
as automatic bug-fix tickets: this project has locked decisions and long-standing
exceptions that the generic template doesn't know about.

---

## 1. Where you are (read this first — it changes how you work)

- **This session is on the Netcup VPS itself**, not the Fedora laptop
  (`hostname` = `v2202507290718368018`, Ubuntu 24.04). The working directory
  `/home/zubbyik/wordpress_project` is **the same checkout that staging serves**.
- **Theme edits are live on staging the moment you save a file** — the theme
  is bind-mounted into `malachy-wp` (`docker-compose.yml`:
  `./malachy-portfolio:/var/www/html/wp-content/themes/malachy-portfolio`).
  There is no "draft" stage for staging. Treat every edit as a deploy to staging.
- **Staging:** `imadconsult.zubbystudio.site` — Docker on this VPS
  (`malachy-wp`, `malachy-db`, `imad-automation`) behind Traefik.
- **Production:** `imadconsulting.co.uk` — InMotion shared hosting (PHP/MySQL
  only, no Docker, no Postgres). Malachy runs `git pull` on the host by hand
  after a push. The API is reached cross-origin at `api.imadconsulting.co.uk`.
- **Repo root is full of old untracked screenshots/zips/scratch files** — ignore
  them. `db-data/` and `wp-data/` are container data dirs (gitignored) — never
  edit or commit them. `.env` / `.env.imad` are untracked secrets — never commit
  or paste their values.

---

## 2. Read order (first 30 minutes)

1. `AGENTS.md` — role setup + standing process rules (the rules apply to any
   agent, not only opencode).
2. `CLAUDE.md` — guidance written this session from `/init`. **It is untracked
   and has one wrong command + two gaps** (see §4.8 and §4.9 below).
3. `INFRASTRUCTURE_CONTRACT.md` — investigator output (read-only; also untracked).
   This handover reconciles it against what the project actually requires.
4. `docs/handover/Imad-project-context.md` — "single source of truth" for locked
   decisions and infrastructure. **It lags** (see §3): trust recent handovers
   over it when they disagree.
5. Latest handovers in `docs/handover/`: `HO-079`
   (header CTA → Business Checkup), `HO-080` (mobile-only nav entry +
   `seed_business_checkup_page()`), and `HO-057`/`HO-064` (production reseed,
   business checkup). `HO-054`…`HO-080` supersede the stale context doc.
6. `docs/handover/3D-carousel-for-jobs-section.txt` only if touching the jobs
   showcase; the last UI work (HO-051…HO-053, v1.3.17–1.3.21) is already in
   `malachy-portfolio/`.

---

## 3. Ground truth snapshot (verified with raw output today)

```
$ git status -sb
## main...origin/main
?? CLAUDE.md
?? INFRASTRUCTURE_CONTRACT.md
?? ram_audit.sh

$ git log --oneline -1
22c0f64 feat(nav+seeder): mobile-only checkup menu entry, seed_business_checkup_page() (HO-080)

$ git log --oneline origin/main..HEAD | wc -l
0                       # local main == origin/main; nothing unpushed

$ rg -n "MALACHY_THEME_VERSION" malachy-portfolio/functions.php | head -1
define( 'MALACHY_THEME_VERSION', '1.3.22' );
# style.css Version: 1.3.22

$ curl staging  ... main.css?ver=1.3.22
$ curl production ... main.css?ver=1.3.22
```

Notes:
- **Staging and production both serve v1.3.22 right now.** `Imad-project-context.md`
  still says production is 1.3.14 and "v1.3.15 → v1.3.21 production deploy
  pending" — that text is stale and should be corrected when convenient.
- `HO-080`'s status line says "committed locally, NOT pushed, NOT deployed",
  but `main == origin/main` and both sites serve 1.3.22 — so that status line is
  stale too (the push/deploy has since happened). Verify before repeating any
  status claim.
- No `.github/` directory exists in the repo (confirmed).
- `/tmp/wp-cli.phar` exists inside `malachy-wp` right now (7.1 MB, Oct 1).
  It is **not** baked into the image — it disappears if the container is recreated.

---

## 4. Reconciliation: what the contract expects vs what this project requires

The global `MASTER_CONTEXT.md` law says "all deploys through GitHub Actions";
the investigator flagged a violation. The coordinator's job is to separate:

- **Expected** = the generic estate rule/template / `MASTER_CONTEXT.md`.
- **Required** = this project's locked decisions, Malachy's standing rules, and
  the real host constraints.

| # | Finding (contract) | Expected (global/template) | Required (this project) | Verdict / recommended action |
|---|---|---|---|---|
| 1 | **Deploy law violation** — no GH Actions; staging = live bind-mount on VPS, API = `docker compose up` on VPS, prod = manual `git pull` on InMotion | "Deploy only through GitHub Actions" | Staging is deliberately a live checkout (no draft step); production is InMotion shared hosting that can't take the `appleboy/ssh-action` template as written; this is long-standing practice, not a regression | **Needs Malachy's ruling.** Do **not** add a workflow unasked. Recommend: record this project's deploy flow as an accepted exception in `MASTER_CONTEXT` (staging + prod stay manual; if anything later, CI runs tests only, not deploys). |
| 2 | **Network** — compose pins external `openagile_openagile_network` via `name:`; Traefik's `providers.docker.network` says `openagile_network` (no such network) | use the shared external network | Routing works today only because each container has exactly one network; an agent "fixing" the compose network to `openagile_network` would break it | **Do not rename the compose network.** Optional low-risk hardening: add `traefik.docker.network=openagile_openagile_network` label to `malachy-wp` and `imad-automation`, or fix Traefik config (outside this repo, own decision). |
| 3 | **Certificates** — API uses `letsencrypt-http` (not `cloudflare`); MASTER_CONTEXT template + `imad-automation/docker-compose.snippet.yml` reference a non-existent `letsencrypt` resolver | template says `letsencrypt`/`cloudflare` | The API **must** stay on `letsencrypt-http` — locked decision (Cloudflare token can't see the `imadconsulting.co.uk` zone; lego creds are process-wide). Staging WP correctly uses `cloudflare`. Real resolvers: `cloudflare`, `letsencrypt-http` | **Locked — do not "fix" the API resolver.** Only fix the stale **snippet**: `letsencrypt` → `letsencrypt-http`, real network name (`openagile_openagile_network`), and consider adding the `traefik.docker.network` label. |
| 4 | **Databases** — WP MySQL 8.0 container (`malachy-db`) + shared Postgres `openagile_postgres` reused (`imad` db, `imad_user`) | reuse shared Postgres, no new Postgres | WordPress requires MySQL/MariaDB — the project-owned MySQL is necessary, not a duplicate Postgres. Shared Postgres is correctly reused (schema `migrations/001_init.sql`). Hostname gotcha: `openagile_postgres`, not `postgres` | ✅ Compliant. Don't duplicate Postgres. Don't consolidate MySQL with `zubby-studio-ghost-db` without Malachy. |
| 5 | **Secrets in tracked compose** — contract listed this as [UNKNOWN] because its check was blocked | secrets in `.env` only | **Verified by key scan today (values not printed):** `docker-compose.yml` (tracked) contains **literal** values for `WORDPRESS_DB_PASSWORD`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and also `IMAD_ANTHROPIC_API_KEY`, `IMAD_FORM_SECRET`, `IMAD_ADMIN_API_KEY`. `.env` / `.env.imad` exist and are untracked/gitignored | **Real open security item (context item 4), decision for Malachy.** Moving values to `.env` has no downtime; note these values are already in git history, so treat rotation as part of the decision. Never paste values into docs/chat. |
| 6 | **Volumes** — `./wp-data` and `./db-data` bind mounts inside the project dir; declared named volumes are dead declarations; dirs owned by container UIDs | named volumes per MASTER_CONTEXT | Bind mounts are gitignored and working; moving needs **downtime + a backup** of WP files/DB | **Decision for Malachy; do not migrate unilaterally.** Low urgency. |
| 7 | **Two `MASTER_CONTEXT.md` copies** disagree: `openagile/` says `.zubbystudio.site`, `openagile_2/` says `.zubbystudio.shop`; investigator template still says `.shop` | one canonical copy | Live sites/routing use **`.site`** → treat `openagile/` as canonical; the `openagile_2/` (root-owned, Jun 15) copy is stale | Recommend Malachy confirm `openagile/` is canonical and quarantine/remove the other copy + fix the investigator template. |
| 8 | **WP-CLI command wrong in `CLAUDE.md`** — `docker exec malachy-wp wp malachy seed --allow-root` | correct commands in CLAUDE.md | `wp` is not on PATH in `malachy-wp`; only ephemeral `/tmp/wp-cli.phar` exists | **Safe one-line doc fix:** change to `docker exec malachy-wp php /tmp/wp-cli.phar malachy seed --allow-root` and note the phar is ephemeral (goes away on container recreate). Permanent install = Malachy decision (§5 Q4). |
| 9 | **CLAUDE.md context gaps** — no mention the checkout is on the VPS; no mention of deploy-rule deviation | — | Both are true and important for future agents | Add two lines to `CLAUDE.md`: "checkout is on the VPS; theme edits live immediately on staging" and "project uses manual staging/prod flow — do not add GH Actions deploy unasked". |

Other constraints worth keeping in view (from the contract's Implicit Rules):
- `IMAD_ALLOWED_ORIGINS` must include both production and staging origins (else CORS fails on the missing one).
- Staging `WP_HOME`/`WP_SITEURL` are pinned in `WORDPRESS_CONFIG_EXTRA`; `wp option update home` has no effect (HO-064).
- Never retry a failing Let's Encrypt issuance without fixing the root cause (rate limits).
- Production has no Docker/Postgres — theme runtime must work on plain PHP/MySQL shared hosting.
- Shared form handler (`inc/contact-handler.php`) has two callers (Contact + Discovery); both nonce names (`malachy_nonce`/`discovery_nonce`) and both honeypot names (`website`/`malachy_hp`) must keep working. Check every caller before touching shared templates/JS (recurring failure pattern, HO-026/HO-041).
- Lead notifications fire Telegram and email independently (`Promise.allSettled`) — never chain them.

---

## 5. Open decisions — for Malachy (with my recommendation)

The contract's four questions, restated with context and a recommended default
so you can put them to Malachy as a decision list:

1. **GitHub Actions for `imad-automation`?**
   *Recommendation: keep VPS-local `docker compose up -d --build imad-automation`
   as the accepted exception*, record it in `MASTER_CONTEXT` and `CLAUDE.md`.
   Production stays manual `git pull` (InMotion can't take the standard template).
   Do not build a workflow unless Malachy asks.
2. **Which `MASTER_CONTEXT.md` copy is canonical?**
   *Recommendation: `openagile/` (`.zubbystudio.site`)* — matches live routing.
   Ask Malachy to confirm and retire `openagile_2/` (`.shop`).
3. **Move DB credentials to `.env` now, and move `wp-data`/`db-data` to Docker volumes?**
   *Recommendation:* yes to `.env` (quick, no downtime; plan credential rotation
   separately), **defer** the volume migration until a planned maintenance window
   with a backup & restore test. Both need Malachy's go-ahead.
4. **Install WP-CLI permanently in the staging container?**
   *Recommendation: yes eventually* (e.g. a tiny Dockerfile/entrypoint) so the
   phar can't vanish; meanwhile fix `CLAUDE.md` to the working phar form. The
   image change is a compose rebuild — needs Malachy's go-ahead.

---

## 6. Safe, low-risk fixes you can do now (no new decisions needed)

Ordered, each a tiny unit — write an `HO-081`-style handover and get Malachy's OK
before pushing (per standing rules, pushing + production need explicit go-ahead):

1. `CLAUDE.md`: correct the seed command to the phar form and note it's ephemeral.
2. `CLAUDE.md`: add the two missing context lines (checkout lives on the VPS →
   edits are live on staging; do not add a GitHub Actions deploy without a ruling).
3. `imad-automation/docker-compose.snippet.yml`: `letsencrypt` → `letsencrypt-http`,
   placeholder network → real network name; note root `docker-compose.yml` is authoritative.
4. `docs/handover/Imad-project-context.md`: refresh the stale "Last updated" /
   versions / production deploy item to match observed v1.3.22 on both sites and
   HO-079/HO-080 status.
5. Do **not** touch volumes, secrets, Traefik resolver, network names, or add CI
   workflows until Malachy rules.

---

## 7. Commands cheatsheet (verified form)

```bash
# Versions live on each environment (raw check before assuming)
rg -n "MALACHY_THEME_VERSION" malachy-portfolio/functions.php
rg -n "^Version:" malachy-portfolio/style.css
curl -s "https://imadconsult.zubbystudio.site/?v=check" | rg -o 'main\.css\?ver=[0-9.]+'
curl -s "https://imadconsulting.co.uk/?v=check"        | rg -o 'main\.css\?ver=[0-9.]+'

# PHP syntax check on changed theme files
php -l malachy-portfolio/inc/data-seeder.php

# WP-CLI in the staging container (wp is NOT on PATH; phar is ephemeral)
docker exec malachy-wp php /tmp/wp-cli.phar malachy seed --allow-root

# Unit tests (node:test, zero deps)
node --test tests/unit/

# Playwright (baseURL defaults to PRODUCTION; override for staging)
VISUAL_BASE_URL=https://imadconsult.zubbystudio.site \
  npx playwright test --config=tests/visual/config/visual.config.ts business-checkup.spec.ts --project=desktop

# Theme zip (output: ../build/malachy-portfolio.zip)
bash malachy-portfolio/bin/build.sh

# Git state (verify, don't assume)
git status -sb && git log --oneline -3
```

`npm test` is a placeholder that exits 1 — use the commands above.

**Standing process rules (from AGENTS.md, apply to you too):**
- Investigate before deciding (grep, curl, `git log -S`, direct reads).
- Raw command output, not narrated summaries, as evidence for any claim.
- State deviations from a plan explicitly with the reason.
- Production deploy is its own tracked step with its own verification.
- Write a handover `docs/handover/HO-NNN-<slug>.md` for every completed unit
  (frontmatter: `type/project/title/date/from/to/status/priority`, raw evidence).
- Never retry a rate-limited operation (Let's Encrypt) before fixing root cause.
- Never check only one caller of shared code.
- Never commit secrets.
- When blocked on something only Malachy can answer — say so plainly and wait.

**Never without Malachy's explicit go-ahead:** `git push`, `docker compose`
changes/restarts, any production deploy or reseed.

---

## 8. What is in flight / next units

- **Latest committed work:** `22c0f64` — HO-079 (header CTA becomes the
  `Business Checkup` link; nav item removed) + HO-080 (mobile-only nav menu
  entry for the checkup; `seed_business_checkup_page()` added to the seeder so
  the page can't go missing again). `main == origin/main`, both environments
  serve v1.3.22.
- **Jobs showcase (HO-051…HO-053, v1.3.17–1.3.21):** 3D looping card showcase
  with borderless two-half desktop layout, mobile full-viewport stacked cards
  with a dotted progression overlay (v1.3.21), tablet swipe deck, desktop
  autoplay + dots + 3s resume. Experience duplicates removed (HO-052, v1.3.20);
  section rhythm/padding fixes done. Staging tentatively approved; final copy
  and heading decisions are Malachy's.
- **Untracked files at root:** `CLAUDE.md`, `INFRASTRUCTURE_CONTRACT.md`,
  `ram_audit.sh` (and this file, `wordpress_claude_handover.md`). Decide with
  Malachy whether `CLAUDE.md` should be committed (it's guidance for Claude Code,
  so probably yes once corrected); the contract is investigator output.
- **Known open items historically on record:** SEO Phase 0 blockers (SEO plugin
  install, GSC verification token, Request Indexing) — see HO-042/047/049;
  MySQL/API credentials literal in tracked compose (see §4.5); production
  WordPress `blogname`/tagline cleanup; Google Search Console items. Check the
  newest HO files for the latest status.

---

## 9. Suggested first moves for you (coordinator)

1. Read §2 list; then re-run the §3 verification commands yourself (don't trust
   this snapshot blindly — you're on the VPS; staging edits are live).
2. Open a short decision list for Malachy from §5 (4 questions with the
   recommended defaults).
3. Apply §6 doc-only fixes as one small handover (`HO-081`) once Malachy approves;
   no push/deploy before that.
4. For infrastructure work, follow the contract's Implicit Rules in §4 and never
   "remediate" the locked exceptions (API certresolver, network name, WP MySQL).
5. Continue feature/queue work from the most recent handover; keep the raw-output
   evidence rule and the shared-caller rule.

---

*End of handover. This document is a draft written by the outgoing session; it is
untracked. Move it to `docs/handover/` and/or rename to `HO-081-…` if you want it
in the permanent record.*
