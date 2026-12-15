---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-081 — Coordinator walkaround: ground truth re-verified, doc-only fixes (CLAUDE.md, snippet, project context)
date: 2026-12-15
from: Claude Code (coordinator)
to: Malachy (approval + the 4 open decisions) / Claude[Sonnet] Web (review)
status: IMPLEMENTED — doc-only, committed locally on Malachy's instruction. NOT pushed, nothing deployed
priority: LOW (docs) / HIGH (open decision 3, secrets rotation)
---

Source: `docs/handover/wordpress_claude_handover.md` (OpenCode walkaround; moved from the repo root and committed with this HO, with an errata line added) §6, items 1–4.
I applied it after re-running its §3 checks myself (§9.1 of that document).

## A. Ground truth re-verified (raw output)

```
$ git status -sb
## main...origin/main
?? CLAUDE.md
?? INFRASTRUCTURE_CONTRACT.md
?? ram_audit.sh
?? wordpress_claude_handover.md
$ git fetch -q origin; git log --oneline origin/main..HEAD | wc -l
0
$ git log --oneline -1
22c0f64 feat(nav+seeder): mobile-only checkup menu entry, seed_business_checkup_page() (HO-080)
functions.php:17: define( 'MALACHY_THEME_VERSION', '1.3.22' );
style.css:7:      Version: 1.3.22
https://imadconsult.zubbystudio.site main.css?ver=1.3.22
https://imadconsulting.co.uk         main.css?ver=1.3.22

$ docker exec malachy-wp sh -c 'ls -la /tmp/wp-cli.phar; command -v wp || echo "wp not on PATH"'
-rw-rw-r-- 1 1000 1000 7142777 Oct  1 22:01 /tmp/wp-cli.phar
wp not on PATH

$ docker exec -e PAGER=cat malachy-wp php /tmp/wp-cli.phar --allow-root help malachy 2>/dev/null | head
NAME
  wp malachy
DESCRIPTION
  Malachy Seeder Command
SYNOPSIS
  wp malachy <command>
```

Without `PAGER=cat`, `help` fails with `sh: 1: less: not found`. Every phar call also prints a harmless
`Constant WP_DEBUG already defined` warning. I did not run `malachy seed` (it writes to the DB).

HO-058 exposure re-check. GETs on production, status codes only:

```
403 docker-compose.yml
403 docs/handover/HO-058-production-repo-exposure.md
403 AGENTS.md
403 docs/handover/
200 malachy-portfolio/style.css
```

The 66575ff `.htaccess` fix is live. The exposure is closed. The secrets that were exposed are not rotated (see §C, item 3).

## B. Changes (all doc/reference files, no runtime code)

| File | Change |
|---|---|
| `CLAUDE.md` (untracked) | Replaced the wrong seed command with the verified phar form plus a `help` form, and noted the phar is ephemeral. Added: this checkout is on the VPS and edits go live on staging; HO status lines can lag, so verify first; the accepted exception to the GH-Actions deploy law (no CI deploy without a ruling); the locked infra items (resolver, network name, Postgres host, MySQL) |
| `imad-automation/docker-compose.snippet.yml` | `certresolver=letsencrypt` → `letsencrypt-http`. Placeholder network → `traefik-public` / `name: openagile_openagile_network`. DB host `postgres` → `openagile_postgres`. Header now says the root compose is authoritative. Parses as YAML. The root `docker-compose.yml` is untouched |
| `docs/handover/Imad-project-context.md` | Partial refresh: new "Last updated" that flags HO-054…080 as newer; theme version line → v1.3.22 on both sites plus the production checkout path; item 4 now records the HO-058 exposure (so DB-password rotation is part of the decision); item 7 → superseded, with the production *reseed* explicitly not re-verified |
| `INFRASTRUCTURE_CONTRACT.md` (untracked) | Two uncertainties marked resolved (secrets literal; phar form verified) |

**Deviations, stated:**
1. The walkaround §6 says "once Malachy approves". The only approval I have is the instruction to read
   the walkaround "for the answers". I took that as approval for the §6 doc-only items. I did not take it
   as rulings on the §5 decisions, which change infrastructure. So nothing is committed or pushed. Review the
   diff and say if you want a commit.
2. The project-context refresh is **partial**. HO-054 through HO-078 (Hermes orchestrator, Ollama
   worker, deterministic_shadow live mode, business checkup) are not folded into it. That is a larger
   rewrite, and the status lines of those handovers would each need verifying first.
3. Beyond the walkaround's scope: the snippet's DB host fix, and the HO-058 re-check (it
   matters to the secrets decision).

## B2. Errata (found before commit, same day)

The walkaround (§4.5) claimed the tracked `docker-compose.yml` holds literal `IMAD_ANTHROPIC_API_KEY`,
`IMAD_FORM_SECRET` and `IMAD_ADMIN_API_KEY` values. **This is false.** A key-by-key classification (values
not printed) shows that only `WORDPRESS_DB_PASSWORD`, `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD` are literal.
Every other secret is a `${VAR}` reference to `.env`:

```
 14 WORDPRESS_DB_PASSWORD      LITERAL len=48
 45 MYSQL_PASSWORD             LITERAL len=48
 46 MYSQL_ROOT_PASSWORD        LITERAL len=48
 16,17,18,55-60 (OPENCODE_*, TELEGRAM_*, IMAD_*)   ref ${...}  in .env: True
```

A git-history scan (`git log --all -p`, checked for each current `.env` value, not printed) found only the three DB
passwords and `IMAD_FORM_SECRET`. The form secret is public by design: it is a constant in the served
`malachy-portfolio/assets/js/contact.js`, sent as `X-Form-Secret`, and the README calls it a bot filter, not auth.
The Anthropic key, admin key and both Telegram tokens are **not** in history. I corrected the
project-context item 4 and `INFRASTRUCTURE_CONTRACT.md` to match.

## C. Open decisions — Malachy only (walkaround §5, recommendations unchanged)

1. **GitHub Actions for `imad-automation`?** Recommend keeping VPS-local `docker compose` as the accepted
   exception and recording it in `MASTER_CONTEXT.md` (`CLAUDE.md` already records it).
2. **Canonical MASTER_CONTEXT?** Recommend `/home/zubbyik/openagile/` (`.site`, matches live routing).
   Retire `openagile_2/` (`.shop`) and fix the investigator skill template (`.shop`, `cloudflare`-only).
3. **Secrets:** move the three DB-password literals to `.env`, and rotate them, because they were publicly
   readable via HO-058 and are in git history. Needs `docker compose` (go-ahead required).
4. **WP-CLI permanently in `malachy-wp`?** Recommend yes, via a small image change (compose rebuild, go-ahead
   required). Until then use the phar form in `CLAUDE.md`.

Malachy ruled (same day): commit `CLAUDE.md` and this HO; move the walkaround into `docs/handover/`. Answers to C1–C4 are carried into HO-082.

## D. Not verified here

- Whether the HO-057 production reseed has run.
- Whether the SEO Phase 0 blockers (item 6) are still open.
- The current state of the HO-074 `deterministic_shadow` live mode.
