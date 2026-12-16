---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-082 — Rulings on HO-081 §C: WP-CLI baked into staging image (done); DB secrets to .env (pending approval); deploy exception + MASTER_CONTEXT (proposed); form-secret rotation procedure
date: 2026-12-15
from: Claude Code (coordinator)
to: Malachy (approvals below) / Claude[Sonnet] Web (review)
status: PARTIAL — Q4 and Q1 done on staging (not committed). Q2/Q3 edits outside this repo proposed, not applied
priority: MEDIUM
---

## Rulings received (Malachy, 2026-12-15)

1. Move the DB secrets to `.env`: **yes**. Also asked how to rotate the form secret (§D).
2. Record the manual deploy flow as an accepted exception: asked **how** (§B).
3. `openagile/MASTER_CONTEXT.md` is canonical; retire `openagile_2`'s copy and fix the investigator template: **yes** (§C, with a new finding).
4. Install WP-CLI permanently in staging: **yes** (§A, done).
5. Commit `CLAUDE.md` + HO-081, and move the walkaround into `docs/handover/`: **done** in `82e0e8f` (local, not pushed).

## A. Q4 — WP-CLI baked into the staging image (DONE on staging)

New `docker/wordpress/Dockerfile`: `FROM wordpress:6.7-php8.2-apache`. It downloads `wp-cli.phar` from the official
`wp-cli/builds` repo, **verifies it against the published `.sha512`** (`sha512sum -c`, so a bad download fails the build),
installs it as `/usr/local/bin/wp`, and sets `ENV PAGER=cat` (the base image has no `less`).
`docker-compose.yml` `wordpress` service: `image: wordpress:6.7-php8.2-apache` → `build: ./docker/wordpress` +
`image: malachy-wp:6.7-php8.2-wpcli`. Nothing else in the service changed.

```
$ docker build -q -t malachy-wp:6.7-php8.2-wpcli docker/wordpress
sha256:66c900b4a8be…
$ docker run --rm --entrypoint php malachy-wp:6.7-php8.2-wpcli /usr/local/bin/wp --allow-root --version
WP-CLI 3.0.1
$ docker compose up -d --no-deps --no-build wordpress
 Container malachy-wp Recreated / Starting / Started
$ docker ps --filter name=malachy
malachy-wp malachy-wp:6.7-php8.2-wpcli Up 5 seconds
malachy-db mysql:8.0 Up 8 weeks            <- untouched (--no-deps)
$ docker exec malachy-wp sh -c 'command -v wp; wp --allow-root --version; wp --allow-root option get home; …'
/usr/local/bin/wp
WP-CLI 3.0.1
https://imadconsult.zubbystudio.site       <- DB connection works
  wp malachy                               <- seeder command registered
237	business-checkup	publish
200 https://imadconsult.zubbystudio.site/
200 https://imadconsult.zubbystudio.site/business-checkup/
main.css?ver=1.3.22
```

Staging downtime was a few seconds while the container was recreated. Data is safe: `wp-data/` and the theme are bind mounts.
`/tmp/wp-cli.phar` is gone with the old container, as expected. `CLAUDE.md` now uses `docker exec malachy-wp wp --allow-root …`.
**Not committed:** the Dockerfile, the compose change and the `CLAUDE.md` update are in the working tree.

## B. Q2 — How we record the manual deploy flow as an accepted exception

The mechanism is the canonical `/home/zubbyik/openagile/MASTER_CONTEXT.md`. Add a **Project Exceptions** section that
says each entry is a ruled exception, not a violation. Then any investigator or agent that reads MASTER_CONTEXT
first (all of them do) sees the ruling before it flags the "violation". That file sits in a different repo
(`zubbyik/zubbyik-openagile_frappe_update`) with its own handover protocol, and the safety check blocked my
direct edit. So the exact text is ready for you to apply:
`/tmp/claude-1000/s/329901104157/scratchpad/MASTER_CONTEXT-proposed-changes.md`
(it also corrects the `letsencrypt` resolver, the network name and the domain line; see §C).
This repo's `CLAUDE.md` already records the exception (committed in `82e0e8f`).

## C. Q3 — Retiring `openagile_2`'s copy: new facts change the premise

```
openagile    origin zubbyik/zubbyik-openagile_frappe_update   branch main
openagile_2  origin tikeazubike-lab/openagile_2               branch test (uncommitted work present)
             MASTER_CONTEXT.md is tracked and committed in 0b5ec2e (2026-06-19)
             running container estate_portfolio_v3 is served from openagile_2/.worktrees/deploy-main/…
live routers: 13 × zubbystudio.site, 7 × zubbystudio.shop
  .shop: n8n., db. (adminer), blog. + demo. (Ghost), demo. (zubby-studio-frontend)
  .site: everything else, including estate's own testdrive.epm.zubbystudio.site
```

1. `openagile_2` is a separate, active repo with its own remote, and a live service deploys from it. "Retiring" its
   copy means a commit in that repo. I did not touch it.
2. **Neither copy is fully right.** `.shop` is still live for 5 hosts. The canonical copy's `Domain Pattern: *.zubbystudio.site`
   is incomplete, and the proposed edits (§B file) state both.
3. **Investigator template:** the skill lives in a claude.ai-synced plugin directory, so a local edit would be overwritten.
   A patched copy and its diff (11 lines: `.site` domain, real network name, both existing resolvers, canonical MASTER_CONTEXT path)
   are at `/tmp/claude-1000/s/329901104157/scratchpad/investigator-SKILL.patched.md` and `…/investigator-SKILL.diff`. Upload
   them to the plugin's source.

**Needs Malachy:** should `openagile_2/MASTER_CONTEXT.md` be replaced by a pointer to the canonical copy (a commit in
`tikeazubike-lab/openagile_2`), or deleted from that repo?

## D. Q1 — DB secrets to `.env`, and how to rotate the form secret

**Facts (values never printed):** only `WORDPRESS_DB_PASSWORD`, `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD` are literal in the tracked
compose, and the first two are identical. Every other secret is already a `${VAR}` ref (HO-081 §B2).

**Move (DONE, approved in session):** backed up `.env` and the
compose file to the scratchpad. Append `MALACHY_DB_PASSWORD` / `MALACHY_DB_ROOT_PASSWORD` to `.env` with the **current**
values (no rotation, so the next container recreate behaves exactly as now). Replace the three literals with
`"${MALACHY_DB_PASSWORD:?…}"` / `"${MALACHY_DB_ROOT_PASSWORD:?…}"` (compose refuses to start if a key is missing). Then `chmod 600 .env` (currently 664).
No restart is needed. Values are interpolated at the next `up`, and they're identical:

```
backup: /tmp/claude-1000/s/329901104157/scratchpad/backup-211754   (mode 600)
-rw------- 1 zubbyik zubbyik 936 Dec 15 21:17 .env
15:      WORDPRESS_DB_PASSWORD: "${MALACHY_DB_PASSWORD:?set MALACHY_DB_PASSWORD in .env}"
46:      MYSQL_PASSWORD: "${MALACHY_DB_PASSWORD:?set MALACHY_DB_PASSWORD in .env}"
47:      MYSQL_ROOT_PASSWORD: "${MALACHY_DB_ROOT_PASSWORD:?set MALACHY_DB_ROOT_PASSWORD in .env}"
malachy-wp WORDPRESS_DB_PASSWORD == .env MALACHY_DB_PASSWORD: True
malachy-db MYSQL_PASSWORD        == .env MALACHY_DB_PASSWORD: True
malachy-db MYSQL_ROOT_PASSWORD   == .env MALACHY_DB_ROOT_PASSWORD: True
```

The scratchpad backup holds the secrets and is cleared on reboot. Delete it once you're satisfied.

**Rotating the DB passwords afterwards** (they are in git history and were public via HO-058): change the password inside MySQL first
(`ALTER USER 'wordpress'@'%' IDENTIFIED BY …; ALTER USER 'root'@'%' …` via `docker exec malachy-db mysql`), then update `.env`, then
`docker compose up -d --no-deps wordpress` (recreate WP only). `MYSQL_*` env only takes effect at DB initialisation, so changing `.env` alone does nothing to the DB.

**Rotating the form secret.** First, what it is: a bot filter, **public by design**. It sits as a constant in the served
`malachy-portfolio/assets/js/contact.js` (line 97) and is sent as `X-Form-Secret`. Rotating it only resets scanners that learned the
current value. It protects no data. If you still want to rotate, there are two callers to keep in step:
`.env` `IMAD_FORM_SECRET` (checked in `imad-automation/app/main.py:verify_form_secret`) and `contact.js:97`, which is served by **staging and production**.

1. `openssl rand -hex 32` → new value.
2. Edit `contact.js:97`, and bump `MALACHY_THEME_VERSION` + `style.css` Version (cache-bust; assets load with `?ver=`).
3. Put the new value in `.env` `IMAD_FORM_SECRET`. Then `docker compose up -d --no-deps imad-automation` (recreate; `restart` does not reload env).
4. Push, then `git pull` on InMotion, then purge Cloudflare.
5. Verify: submit a test lead from **both** sites, then check the Telegram ping and `leads`; delete the test rows.

Between step 3 and step 4, production's old JS gets `401` from the API. The lead still arrives by email, because the WP AJAX path is independent
(allSettled). The Telegram/DB copy is lost for that window. To get zero loss, make `verify_form_secret` accept a comma-separated list
(old,new) during the switch, then drop the old value. That is a small code change; say if you want it.

## Pending approvals

- Q1 follow-up: rotate the DB passwords (procedure above).
- Commit: `docker/wordpress/Dockerfile`, `docker-compose.yml` (build + `${VAR}` refs, **no secrets left in it**), `CLAUDE.md`, this HO. Nothing is pushed.
- Q3: what to do with `openagile_2/MASTER_CONTEXT.md`. Apply the §B/§C scratchpad edits.

## E. Form-secret rotation, executed 2026-12-16

Malachy edited `contact.js:97` (new 64-hex value) and bumped the theme 1.3.22 → 1.3.23 in `functions.php:17` and `style.css:7`.
The coordinator copied the value into `.env` (backup in the scratchpad, mode 600) and recreated only `imad-automation`
(`docker compose up -d --no-deps --no-build imad-automation`). Values were never printed.

```
.env IMAD_FORM_SECRET == contact.js line 97: True
imad-automation Up 35 seconds (healthy)
container IMAD_FORM_SECRET == contact.js: True
healthz: 200
wrong secret  -> 401
new secret, empty body -> 422      <- auth passes; no lead created
staging     contact.js?ver=1.3.23
production  contact.js?ver=1.3.22  <- OLD secret: its API posts get 401 until deployed
```

**Open until the production deploy:** production leads still reach email (WP AJAX path), but the Telegram/DB copy gets 401.
Close it: commit → push → `git pull` on InMotion → purge Cloudflare → check `contact.js?ver=1.3.23` on production → submit one
test lead from each site → delete the test rows.
