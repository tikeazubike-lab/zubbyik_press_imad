# IMAD-PROJECT-CONTEXT.md — Single Source of Truth

**Purpose**: bootstrap document for whoever is acting as Architect on this
project. Read this before making any new decision — it's the condensed
state of everything decided in HO-022 through HO-049 so you don't have to
re-derive it from 25+ handovers.

**Last updated**: 2026-12-15 (partial refresh, HO-081: versions, item 7 and the
HO-058 exposure re-checked with raw output. HO-054 through HO-080 are NEWER than
the rest of this document. Read them where they disagree with it.)
**Previously updated**: 2026-09-24 (HO-052/053 session: jobs-showcase overhauled to
the 3D looping card design (v1.3.17, still iterating on staging) + mobile
dotted progression re-enabled (v1.3.21), experience duplicates removed +
`create_posts` slug-match fix (v1.3.20), section rhythm/spacing fixes,
experience→testimonials seam separated — nothing committed or pushed per
Malachy's instruction). Prior: HO-050 session
(flat work carousel v1.3.16, outstanding item 2 closed); HO-048/049
(title/meta, REST nonce parity, GSC). MiMo-V2.6-Pro is Architect
(decision-making); MiMo-V2.6-Flash is Implementer
(code/deploy); Claude[Sonnet] Web is Reviewer (every handover); ChatGPT is
Co-reviewer (critical changes). See `AGENTS.md` and `opencode.json` at
project root for the onboarding brief and auto-load configuration.

---

## What this project is

Lead capture + notification system for IMAD Consulting
(`imadconsulting.co.uk`), a solo IT/QA/website consulting business run by
Malachy. Goal: turn a WhatsApp Status content campaign into tracked leads,
without n8n, without paid SaaS, self-hosted where possible.

## Infrastructure (locked facts)

```
Production site:  imadconsulting.co.uk — InMotion shared WordPress hosting
                   (PHP/MySQL only — no Docker, no Postgres there)
Staging site:      imadconsult.zubbystudio.site — WordPress on the Netcup VPS
                   (bind-mounted theme files, always reflects latest code)
Backend API:       api.imadconsulting.co.uk — FastAPI service on the same
                   Netcup VPS, Dockerized, DNS-only (not Cloudflare-proxied)
Shared Postgres:   openagile_postgres container on the VPS (reused, do not
                   create a new instance — same instance also serves the
                   separate EPM v2 project)
Reverse proxy:     Traefik, two certresolvers now exist:
                     - `cloudflare` (DNS-01, existing, used by all
                       zubbystudio.site services — do not touch)
                     - `letsencrypt-http` (HTTP-01, added specifically for
                       api.imadconsulting.co.uk because the Cloudflare
                       token can't see that zone — see Locked Decisions)
Theme repo:        malachy-portfolio (WordPress theme). Staging AND
                   production both serve v1.3.22 (curl main.css?ver=,
                   2026-12-15). Production checkout is
                   themes/zubbyik_press_imad/ with the theme nested in it
                   (HO-058). Check MALACHY_THEME_VERSION + curl both sites
                   before assuming what's live
```

## Locked decisions — do not revisit without a documented reason

| Decision | Why |
|---|---|
| No n8n | Malachy removed it; replaced with a ~350-line FastAPI service (`imad-automation`) — simpler surface area at this project's scale |
| No WhatsApp Status automation, official or unofficial | No officially-supported API exists for Status publishing; unofficial libraries risk a business-number ban. Status stays manual, permanently — not a temporary limitation |
| Dual-channel lead notification (Telegram + email) | Fires both independently via `Promise.allSettled`, never chained — a chained design was caught and rejected in HO-023 because it silently drops leads if the first channel fails |
| `api.imadconsulting.co.uk` (not a zubbystudio.site subdomain) | Reversed once already (HO-028 → HO-029) — this is final. Ties the API to the actual production domain, not personal VPS infrastructure with its own migration history |
| Dedicated Telegram bot (`@imadlead_bot`) for leads only | Separate from the pre-existing WordPress chatbot's bot (`@imadconsultingBot`), so a new lead can't get lost in unrelated chat traffic |
| Contact section reuse, not a new form | One lead-capture form on the site — the existing Contact section was extended, not duplicated. The Discovery Call panel is a separate, pre-existing feature and was never meant to be touched by this work |
| HTTP-01 for `api.imadconsulting.co.uk`'s cert, DNS-01 stays default elsewhere | Traefik/lego credentials are process-wide, not per-resolver — two Cloudflare accounts can't both use DNS-01 in one Traefik instance. HTTP-01 sidesteps this for the one host that needs it |

## Recurring failure pattern — watch for this specifically

**Shared code validated against only one of its callers has broken twice
in this project already**: the honeypot field name (HO-026, only checked
for the Contact form, silently disabled the Discovery form's protection)
and the nonce field name (HO-041, same root cause, deeper — the Discovery
form has never worked at all since it was created). Before touching any
handler, template, or JS file shared by more than one form/feature, check
*every* caller, not just the one being changed.

## Outstanding items (re-verified 2026-09-23 with raw output)

1. ~~`f1eca1f` production deploy + honeypot re-test~~ — **CLOSED 2026-09-23.**
   Production serves v1.3.14 (includes `f1eca1f`; `merge-base --is-ancestor`
   confirmed) and the discovery form renders `name="malachy_nonce"`.
   Honeypot re-test on production passed: filled `website` → fake success;
   filled `malachy_hp` → fake success; legacy `discovery_nonce` field name
   accepted; invalid nonce → "Security check failed". Full raw output in
   HO-049 §4b.
   **Discovery form finding (historical)**: the Discovery Call panel form
   had **never** worked — nonce field `discovery_nonce` vs handler checking
   `malachy_nonce`, mismatched since `2b0b0ce`. Fixed in `f1eca1f`; the
   handler now accepts either field name.
2. ~~Real inbox delivery of `wp_mail()` on production~~ — **CLOSED
   2026-09-23.** Received-email proof delivered by Malachy:
   `assets/tests/gmail_DiscTestScreenshot.png` shows the DiscTest test
   email in the inbox (HO-049 §4b test, received 19:16). Handler-level
   success from HO-049 now backed by actual delivery. Side observation
   from the same screenshot: the From display name is the stale
   production `blogname` ("Malachy – QA Engineer, SysAdmin & IT Support
   Specialist") — cosmetic, note only (fix follows the production
   blogname cleanup).
3. ~~Field-name parity audit~~ — **DONE**: HO-046 (commit `41dd54e`),
   all shared fields match, handler accepts both nonce and honeypot
   variants.
4. **MySQL credentials** — `wordpress_pass`/`root_pass` **rotated**
   2026-09-23 (`41dd54e`, new 48-char hex; DB container recreated). Old
   weak values remain in git history (agreed non-blocking). **Open
   decision**: the *new* values are committed in tracked
   `docker-compose.yml`. They should move to `.env` (untracked) at the
   next compose change. No date set. Re-checked 2026-12-15 (HO-081 §B2): only
   the three DB passwords are literal. All IMAD_*/Telegram/OpenCode
   secrets are `${VAR}` refs to `.env`. HO-058 found the compose file
   publicly readable on production before the `.htaccess` fix (66575ff),
   so DB-password rotation is part of this decision, not optional
   hygiene. As of 2026-12-15 production returns 403 for
   `docker-compose.yml`, `AGENTS.md` and `docs/handover/` under
   `themes/zubbyik_press_imad/`.
5. ~~Test data cleanup~~ — **DONE**: `leads` = 0 rows, `dead_letters` = 0
   rows, verified 2026-09-23 in `openagile_postgres` / `imad` DB
   (`imad_user`).
6. **SEO Phase 0** — §2 checks + §3 items 2–4 executed (HO-047); title /
   meta / jobTitle / subpage-title / GSC-placeholder fixes written and
   verified on staging (HO-049, v1.3.15) — **needs production deploy**.
   Still blocked on Malachy: SEO plugin install, GSC verification token
   (paste into Settings → Malachy Portfolio once deployed), "Request
   Indexing". Known false claim corrected: HO-047's meta description
   "fix" could never work on production (see HO-047 errata); superseded by
   HO-049's hardcoded description.
7. ~~v1.3.15 → v1.3.21 production deploy~~ — **SUPERSEDED 2026-12-15:**
   production serves v1.3.22 and local `main` == `origin/main`. The
   production *reseed* (HO-057 tooling) was NOT re-verified here. Check
   HO-057 and the production content before you assume it ran.
   Original text: everything from HO-049 through
   HO-053 is staged and verified on staging only (title/meta/GSC v1.3.15;
   **jobs-showcase overhaul** v1.3.17 replacing the HO-050 flat carousel, still
   being iterated; padding/rhythm + experience dedupe + seam fix v1.3.18–20;
   mobile dotted progression v1.3.21). Production deploy is its own tracked step
   and must also reseed the 6 project posts + experience de-dupe on production
   (see HO-049 §7, HO-051, HO-052 §9, HO-053).
   Blocked on Malachy's go-ahead; **no commit/push until he says so.**

## Where to find things

- Onboarding brief: `AGENTS.md` (project root, auto-loaded)
- Auto-loaded context: `opencode.json` (project root, `instructions` field)
- Backend code: `~/wordpress_project/imad-automation/`
- WordPress theme: `~/wordpress_project/malachy-portfolio/`
- Handover history: `~/wordpress_project/docs/handover/HO-*.md` (read
  recent ones if something here is unclear — this document is a summary,
  not a replacement for the full record on anything genuinely ambiguous)
- Secrets: `.env` on the VPS only, never committed (confirmed clean via
  full git-history scan in HO-036)

## Standing process rules (apply to every future change)

1. **"Deployed to production" is its own tracked step** with its own
   verification — never assume staging-tested means production-live.
2. **Raw command output, not narrated summaries**, for any claim about
   file/repo/deployment state. This has been the standard since HO-023 and
   has caught real problems every time it was actually followed and
   skipped consequences every time it wasn't.
3. **State deviations from a plan explicitly**, with the reason — don't
   silently resolve an ambiguity and mention it only if asked.
4. **Never retry a rate-limited operation (Let's Encrypt, etc.) without
   first fixing the root cause** — every premature retry in this project's
   history has made the underlying problem worse, not better.
