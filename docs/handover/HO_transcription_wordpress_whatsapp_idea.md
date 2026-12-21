type: HANDOVER (architecture and design, discovery stage)
project: IMAD Consulting Studio: Audio and Video Transcription service
title: Taking transcription from one finished job to a service on WordPress, the blog and the WhatsApp funnel
date: 2026-12-20
from: Claude (Architect)
to: Business owner (decisions in section 9), then implementation agents (section 10)
status: PHASE 0 DONE. D1-D8 answered 2026-12-21 (section 9.1). Website spec: HO-089.
inputs:
  - idea_transcription_brainstorm.md (ChatGPT's proposal, reviewed in section 3)
  - The finished Pastor Cecilia job (~/yt-youtube-download/transcribe_testimony/ on netcup)
  - The youtube-transcription skill and its server kit (~/transcription-kit/)
  - portfolio_website_laptop_station/HANDOVER.md, HO-061.md, HO-063 (website and funnel)
  - A live check of the netcup server (2026-12-20)
---

# HO: Transcription service across WordPress, the blog and the WhatsApp funnel

## 1. Mission

Turn the capability proved on the Pastor Cecilia job into a service you can sell. That means three pieces:

1. **A delivery capability** that can be repeated: intake, transcription, QA, documents, handover. Most of this already exists.
2. **A commercial surface** on the existing WordPress site: a service page, blog posts, and later a case study.
3. **A lead route** through the existing funnel: WhatsApp Status, then the website, then the contact form, then imad-automation, then Telegram.

The working rule for all three: **reuse what exists, add the smallest new surface, and don't destabilise the live funnel.** HO-063 set the same rule for the Business Checkup, and it applies here.

## 2. What already exists (verified, not assumed)

### 2.1 Delivery capability (proved on one job)

| Asset | Where | State |
|---|---|---|
| Two-pass engine (whisper.cpp medium.en with accent and glossary priming, a guarded retry, and a local LLM choosing between readings) | `~/transcription-kit/context_transcribe.py` | Works. Tested end to end. |
| Audio fetch (YouTube and other links to 16 kHz WAV) | `fetch_audio.sh` | Works. YouTube sometimes asks for cookies. |
| Long jobs as systemd user services (survive the power cuts at home) | `run_job.sh`, `job_status.sh` | Works. |
| Human listening loop (listen list, then verdicts file, then exact edits) | skill `references/review_and_approval.md`, `apply_edits.py` | Proved: 6 verdicts applied. |
| Book-style narrative and a plain-language approval document | skill `references/narrative_style.md`, `md2docx.js` | Proved. Word file validated. |
| Plain transcript to Word (paged, A4) | `txt2docx.js` | Proved: 405 lines matched exactly. |
| Claude Code skill and a claude.ai zip | `~/.claude/skills/youtube-transcription/`, `you-tube-download/transcription_skill/` | In sync. |

**Real numbers from the first job.** Use these when quoting; don't use guesses.

| Measure | Value |
|---|---|
| Audio | 2 videos, about 67 minutes (39:11 and 28:09) |
| Segments flagged for a second pass | 55 (34 and 21) |
| Server time | about 3 to 3.5 hours of compute per hour of audio |
| Doubtful items still open after machine review and the user's listening | 19 `[?]` marks in the narrative, 20 questions for the speaker |
| Human time (listening, editing, approval document) | **Not recorded.** Record it on the next job (see section 9, D7). |

### 2.2 Website and funnel (from HANDOVER.md, HO-061 and HO-063, plus the server check)

- **WordPress:** classic theme `malachy-portfolio`, PHP and plain JavaScript, GSAP on the homepage. No build step and no npm.
- **Contact flow:** one contact form, handled by `inc/contact-handler.php`. It already covers nonce, honeypot, rate limit, `wp_mail` fallback, the POST to imad-automation, the Telegram notification, the dead-letter queue and idempotency.
- **imad-automation (FastAPI):**
  - `/api/leads` takes `LeadIn`: name, contact, problem_text, source_campaign.
  - `/r/{source}` tracks a click and redirects to the **homepage** with `utm_source` and `utm_campaign`.
  - A daily stale-lead reminder.
  - Postgres is shared.
- **Service context:** `/?service=<slug>&utm_source=..&utm_campaign=..#contact`. The existing slugs are `fix-spam`, `wp-rebuild`, `m365-setup` and `email-audit`. HO-063 says "do not invent additional service slugs" for that scope, so adding one here is a deliberate decision (D2).
- **WhatsApp:** a `wa.me` link from a central setting (`malachy_whatsapp`). Status posts are made **by hand**. HANDOVER.md deliberately leaves out WhatsApp automation, because no supported API exists for Status.
- **Business Checkup** (`/business-checkup/`): specified in HO-063. Whether HO-064 (the implementation) was finished is **not verified** here.

### 2.3 The server: one box does everything

The 2026-12-20 check found that the netcup host (4 cores, 7.8 GB RAM, no GPU) runs all of these at once:

- the transcription kit and ollama
- `malachy-wp` and `malachy-db` (the live website)
- `imad-automation`
- `traefik`
- `n8n`
- a full Frappe stack
- Ghost (`zubby-studio-*`)
- `estate_portfolio_v3`
- `wg-easy`
- `woodpecker_agent`

The load average is about 1.1 with no transcription running. This matters for blocker B1.

## 3. Assessment of the ChatGPT proposal

**Keep these. They are sound and match what we learned:**

- Sell outcomes, not technology.
- Separate transcription, minutes and action reports as different deliverables.
- Keep transcription, editing, ghostwriting and translation distinct.
- Quote rather than publish a fixed price.
- Use one page under Work, not a new navigation tree.
- Launch with a few offers, not 70.
- "Never silently invent missing speech." This is already the skill's first rule.
- Build a test set for each accent before advertising a language.
- Add a case study with consent.

**Correct these. They conflict with the real environment:**

| ChatGPT says | Reality | Correction |
|---|---|---|
| A WhatsApp keyword `TRANSCRIBE` triggers an automatic reply | There is no WhatsApp API in the stack, and automation was deliberately left out (HANDOVER.md §1, §6). The WhatsApp Business app has quick replies and greeting messages, but no keyword triggers. | Use a quick reply (`/transcribe`) sent by hand, plus a `wa.me` link with the message pre-filled ("TRANSCRIBE: …") so the enquiry is recognisable. See B3. |
| `service=audio_video_transcription` | The existing slugs are short kebab-case. It's also unknown whether the lead record stores `service` at all (`LeadIn` has no service field). | Use `transcription`, and possibly `story-to-book` (D2), after verifying how `?service=` is consumed. See B4. |
| "Lead should enter your existing enquiry management system" from WhatsApp | Only the website form writes to `leads`. A WhatsApp chat never reaches it. | Use a manual logging rule (B3). Don't build a new endpoint. |
| Launch "Meetings to Minutes" as one of three first offers | No speaker labelling (diarization) exists. A meeting transcript without speaker labels can't support minutes. | Defer it to Phase 4. Launch with "Recording to Document" and "Story to Book Foundation". |
| Advertise Nigerian Pidgin, Igbo, Yoruba, Hausa and French | The engine uses `medium.en`, which is **English only**. It has been tested on one Krio-influenced speaker. | Advertise English (African and other accents) only. Other languages come after a QA set and a reviewer (B6). |
| "Python-docx" and a provider-independent stack | Documents are built with Node `docx` (proven). Pandoc and LibreOffice aren't on the server, so there's no PDF. | Keep the Node tools. Choose a PDF route (B9). An engine abstraction is a tube_sync matter (B10), not a launch need. |
| Deliver "DOCX · TXT · PDF · SRT · VTT" | TXT, SRT and DOCX are proven. VTT is a trivial conversion. PDF isn't available yet. | List only what can be delivered on launch day. |
| A 15-module skill programme before launch | Most of the delivery capability already exists. | Launch on the existing kit. Grow the modules from real orders. |

## 4. Blockers and risks

Severity: **H** blocks the launch, **M** must be solved during Phase 1–2, **L** can wait.

| # | Blocker | Sev | Why it matters | Resolution |
|---|---|---|---|---|
| B1 | **Transcription shares one 4-core box with the live website** | H | A job runs for 3–4 h per audio hour on all cores, plus ollama (several GB of RAM). Customer jobs would slow the site and the lead API, which is the funnel that brings the customers. | Run jobs with `-p CPUQuota=200% -p Nice=19 -p MemoryMax=4G` on the `systemd-run` unit and lower `threads` to 2. Measure the site's response time during a job. If it isn't acceptable, decide on a dedicated worker box or hosted transcription (D5). |
| B2 | **Human time is the real limit and isn't measured** | H | The machine passes don't finish a job. The listening and approval loop does (the first job still has 20 questions open). Without hours per audio hour, neither price nor turnaround can be promised. | Time each stage on the next 2–3 jobs (D7). Promise turnaround in working days, not hours. |
| B3 | **WhatsApp enquiries don't enter the leads system** | H | The funnel's reporting (source_campaign, stale-lead reminders) only sees website leads. Transcription buyers will mostly use WhatsApp. | Decide on one rule (D3). Option A: send WhatsApp enquirers to the service page form. Option B: the owner logs the lead through the same form, with `source_campaign=wa-direct`. No new endpoint, no n8n flow until a decision is recorded in an ADR. |
| B4 | **`?service=` handling for a new slug is unknown** | M | If the contact form maps slugs to fixed options or ignores unknown ones, `transcription` could be dropped silently. | First task for the implementation agent: read how `contact.js` and `contact-handler.php` read `service`, and whether it reaches `problem_text` or a column. Report back before changing anything. |
| B5 | **`/r/{source}` redirects only to the homepage** | M | Status QR codes for transcription would land on the homepage, not the service page. | Choose one (D4). Option A: link straight to `/transcription/?utm_source=status&utm_campaign=trNNN`, losing the click count. Option B: give `/r` an allowlisted `to=` target (a backend change, needs an ADR, and must not become an open redirect). HO-063 forbids changing `/r` in its own scope, so this is a separate decision. |
| B6 | **Accent and language coverage is unproven** | M | One speaker, one accent. The next customer may be Nigerian, Ghanaian or Caribbean, or sing, or have a noisy hall. | Build a QA set of 5–8 public clips (Nigerian, Ghanaian, Sierra Leonean, Caribbean English; church PA, phone, outdoor) and measure word error rate against hand transcripts. Advertise only what passes. |
| B7 | **Data protection (UK GDPR)** | H | Testimonies contain health and religious data, which are special-category data. Customers will send recordings of other people. | Before taking the first paid job: a privacy notice section, a retention rule (for example, delete audio 30 days after delivery), a written statement that processing is on our own server with no third-party AI, consent wording in the order confirmation, and a check of the ICO registration (data protection fee). |
| B8 | **Rights to the content** | M | Customers will send YouTube links to other people's videos, and songs under copyright appear in recordings (the first job had them). | Intake asks "Do you own this or have permission?" Song lyrics follow the skill's narrative rule. Don't advertise "download any YouTube video". |
| B9 | **No PDF route and no rendered page check** | L | Customers count pages (the first client asked). The server can't render a layout. | Option: install LibreOffice headless on the server for docx→PDF and page counts, with a size and CPU cost. Option: export on the Windows machine. Until then, deliver DOCX and state its page settings. |
| B10 | **Two transcription stacks** | M | tube_sync's F-005 plans faster-whisper in Docker. The proved pipeline is whisper.cpp in the skill kit. Building both wastes effort. | ADR in tube_sync. Recommendation: the kit stays the production engine for the service. F-005 is re-scoped either to wrap the kit or to stay tube_sync's own subtitle feature. |
| B11 | **Case study needs Cecilia's consent, and her approval is pending** | M | The best portfolio proof can't be published yet. | Ask for permission separately once her approval is back. Prepare an anonymised before/after ("short" heard as "shot") as the fallback. |
| B12 | **YouTube fetching needs cookies at times** | L | A live login cookie on the server is a security risk (already flagged once). | For customers, prefer an uploaded file or an unlisted link. Delete `~/yt-youtube-download/cookie.txt` when not in use. |
| B13 | **Large files arriving by WhatsApp** | L | WhatsApp compresses media sent as a video or voice note. | Intake copy says "send as a Document" or share a Drive or YouTube link. No upload endpoint (no new attack surface). |
| B14 | **n8n is running on the server despite being out of scope** | L | It's a temptation to bolt WhatsApp automation on later without a decision. | Note only. Any use needs an ADR, because HO-063 forbids it for the website scope. |

## 5. Target architecture

```mermaid
flowchart LR
  subgraph Attract
    S[WhatsApp Status episodes trNNN<br/>posted by hand]
    B[Blog posts<br/>WordPress]
    L[LinkedIn / organic]
  end
  subgraph Convert["Website (malachy-portfolio)"]
    P[/transcription/ service page<br/>custom template]
    C["#contact form<br/>?service=transcription"]
    W[wa.me link<br/>prefilled TRANSCRIBE]
  end
  subgraph Record["imad-automation (unchanged)"]
    API[/api/leads/] --> DB[(leads)]
    API --> T[Telegram notify]
  end
  subgraph Deliver["Delivery (netcup, capped)"]
    I[Intake checklist + job.json] --> K[transcription-kit<br/>fetch → 2-pass → listen list]
    K --> H[Human listening + verdicts]
    H --> D[Deliverables: TXT, DOCX, SRT/VTT,<br/>narrative, approval doc]
  end
  S -->|QR / link with utm| P
  B --> P
  L --> P
  P --> C --> API
  P --> W --> O[Owner on WhatsApp Business<br/>quick reply /transcribe]
  O -->|D3 logging rule| C
  T --> O
  O -->|quote accepted| I
  D --> O
```

The principles behind it:

- **One form, one lead table.** WhatsApp is a conversation channel, not a second lead system.
- **The service page is the hub.** Status posts, blog posts and the homepage all point to it. The CTAs it offers are the contact form and WhatsApp.
- **Delivery stays separate from the website.** Nothing on the website calls the transcription kit. Orders are started by a person after a quote. This keeps the attack surface and the load away from the public site.
- **Content goes with consent.** Every case study or quote has written permission behind it.

## 6. Component designs

### 6.1 The service offer (what customers see)

Launch with two offers, and add the others when the blockers clear.

| Offer (public name) | Contents | Built on | Launch? |
|---|---|---|---|
| **Recording to Document** | A clean, human-checked transcript as DOCX and TXT. Timestamped version and SRT/VTT optional. | Two-pass engine, listen list, `txt2docx.js` | Yes |
| **Story to Book Foundation** | The above, plus a narrative in the speaker's voice, chapters, an approval document with questions for the speaker, and editor notes | Narrative style, approval template, `md2docx.js` | Yes. This is the differentiator. |
| Captions Package | SRT and VTT, plus a transcript | SRT exists; VTT is a small addition | Phase 3 |
| Meeting Notes | Transcript with speaker labels, minutes, actions | Needs diarization | Phase 4 |
| Content Repurposing | Articles and posts from a transcript, marked as editorial | Claude writing, after the transcript | Phase 4 |
| Other languages | | Needs a multilingual model, a QA set and a reviewer | Not before B6 |

**Wording rules for all marketing.** These follow the skill's honesty rule:

- Say "human-checked". Don't say "100% accurate", "flawless", "certified", "verbatim legal" or "court".
- Say "Accents we handle well: West African English (tested)". Add accents only as the QA set proves them.
- State plainly that names and local words are confirmed with the client. This is a selling point, not a weakness. The approval document shows it.

### 6.2 WordPress: the service page

- **URL:** `/transcription/`. It could instead be `/work/transcription/` if "Work" is a real page parent; the agent must check, since the navigation may be a homepage anchor (D1).
- **Build:** a custom page template `template-transcription.php`, following the Business Checkup pattern. CSS goes in a page-scoped file. No JavaScript is needed except UTM carry-over. That logic should reuse the same small pattern as `business-checkup.js`, either extracted or copied (the agent decides and records why).
- **Sections:**
  1. Hero: "Your voice. Your story. In writing." with the CTA "Get a quote".
  2. What we turn recordings into: the two offers.
  3. How it works: 4 steps. The client sends a file or link; we agree format and price; we transcribe and check, and you confirm names; you receive Word files.
  4. Why us: accent-aware, human-checked, private (processed on our own server, not a third-party AI service), and you approve before anything is final.
  5. Before and after: an anonymised example, replaced by a case study once consent exists.
  6. FAQ: turnaround, file types, accents, privacy and deletion, permission to transcribe, pricing basis.
  7. CTAs: the contact form with `?service=transcription` and the WhatsApp link with pre-filled text.
- **Navigation:** no new top-level item. Link from the Work/projects area and from the blog. The navigation already gained "Business Checkup" (HO-063); a second item is a separate decision (D1).
- **Don't change:** the hero logic, `contact.js`, `contact-handler.php`, `/r/{source}`, the FastAPI app or the schema. All of these are out of scope unless D2–D4 say otherwise.

### 6.3 The blog

Its purpose is search traffic and proof. Each post ends with the service page CTA, carrying `utm_source=blog&utm_campaign=<post-slug>`.

| # | Working title | Needs consent? |
|---|---|---|
| 1 | Why AI transcripts mishear African accents, and how we fix it | No. Use generic or anonymised examples. |
| 2 | From YouTube testimony to book manuscript: the steps | No, if kept generic. Yes, if it names Cecilia. |
| 3 | What to ask for: transcript, clean transcript, minutes or manuscript? | No |
| 4 | Recording tips for churches and interviews that save you money | No |
| 5 | Case study: a two-part testimony becomes a book foundation | **Yes (B11)** |
| 6 | Your recordings are private: how we handle and delete them | No. Publish it alongside the privacy notice (B7). |

The blog runs on WordPress (`malachy-wp`), not Ghost. Ghost (`zubby-studio-ghost`) belongs to the separate Zubby Studio brand. Confirm the blog's location (D1).

### 6.4 The WhatsApp funnel

- **Business profile:** add a catalogue item for each offer (name, short description, "price on quote").
- **Quick reply `/transcribe`:** the intake questions, adapted from ChatGPT's script and kept to five questions:
  1. What is the recording (video, voice note, sermon, interview, meeting)?
  2. How long is it, roughly?
  3. Who speaks, and with what accent or language?
  4. What do you want back (transcript, Word document, captions, book foundation)?
  5. Is it yours, or do you have permission to transcribe it?

  Then: "Please send the file as a **Document** (not as video) or share a link."
- **Labels:** "Transcription lead", "Quoted", "In production", "Delivered".
- **Status campaign:** episodes `tr001` to `tr006`, compressed from ChatGPT's 8 steps.
  1. Recognition: the hook question.
  2. Problem: hours of recordings that can't be searched.
  3. Before and after: shot heard instead of short, and the corrected text. Anonymised.
  4. What you get: the two offers.
  5. Proof: a page from an approval document, blurred.
  6. CTA: a QR code or link to the service page.

  Each episode's link carries `utm_source=status&utm_campaign=trNNN` (the routing depends on D4).
- **Logging:** follows D3. No automation, no n8n and no WhatsApp API until an ADR says otherwise.

### 6.5 Delivery operations: making each job repeatable

1. **Intake checklist**, which becomes `job.json`: the source, who speaks, accent and setting, the glossary (names, places, scripture, songs), the offer, the deliverables, the deadline, and permission and consent recorded.
2. **Quote sheet:** a spreadsheet with these inputs: audio minutes, audio quality (1–3), number of speakers, music or singing, offer, extras (timestamps, captions), turnaround.
   - The cost side uses **measured** human hours (B2). Compute on our own server is close to free, but it is slow.
   - Prices come from researched UK and Nigerian market rates, kept separate from IMAD's proposed price (as the brief rightly says). No prices until D7 data exists.
3. **Production:** the existing skill, stages 2–6, with the CPU cap from B1.
4. **QA gate before delivery:**
   - Every listen-list row has a verdict or a `[?]`.
   - Every `[?]` has a question for the client.
   - Names have been checked against the glossary.
   - The DOCX has been validated, its text has been compared with the source, and its page settings are stated.
5. **Delivery:** a Word file with a plain-language briefing (the approval template), a revision window (for example, one round within 14 days), and the retention date stated.
6. **Closure:** delete the audio on the retention date. Ask for a testimonial and for case-study permission.

## 7. Phased roadmap with gates

| Phase | Scope | Exit gate (evidence, not claims) |
|---|---|---|
| **0. Decide** | The owner answers D1–D8. | This file is updated with the answers. |
| **1. Ready to deliver** | Resource caps in `run_job.sh` (B1); intake checklist, quote sheet skeleton, delivery checklist; privacy notice and retention rule (B7); accent QA set started (B6); ADR on engine ownership (B10). | A capped job runs while the site's response time stays within a stated limit (measured). Privacy text is approved. A QA report on at least 3 accents exists. |
| **2. Service page** | `/transcription/` template, slug decision (B4), UTM carry-over, FAQ. Implementation handover in the website repo (HO-065 or the next free number). | The HO-063-style checks pass: RED to GREEN tests, visual regression, no change to the contact flow. A test lead arrives in Telegram with the transcription context. |
| **3. WhatsApp and blog** | Catalogue, quick reply, labels, Status tr001–tr006, blog posts 1, 3, 4 and 6, and the VTT output. | Status links land on the service page with UTMs. The posts are published. |
| **4. Expand** | Case study (after consent), diarization and Meeting Notes, PDF route (B9), content repurposing, other languages after QA. | Each one gets its own spec and gate. |

## 8. Out of scope for now (do not build)

- A WhatsApp API integration, keyword bots, or Status auto-posting.
- A customer upload endpoint, a customer portal, or online payment.
- A new lead table, endpoint, notification channel or analytics system.
- Automatic transcription triggered from the website.
- Marketing in any language other than English, or "certified"/"legal" transcripts.
- Publishing anything about Cecilia without her written permission.

## 9. Decisions needed from the owner

| ID | Decision | Recommendation |
|---|---|---|
| D1 | Where does the service page live (`/transcription/` or `/work/transcription/`)? Add a navigation item or not? Is the blog on WordPress? | `/transcription/`, no new navigation item, and the blog on WordPress |
| D2 | Which service slugs? | `transcription` and `story-to-book`, if the B4 check shows slugs are stored. Otherwise one slug. |
| D3 | How do WhatsApp leads get recorded? | Owner logs through the site form with `source_campaign=wa-direct` |
| D4 | How should Status links route to the service page? | Link directly now (A). Consider the `/r` `to=` allowlist (B) only if click counts matter. |
| D5 | If capped jobs still slow the site: what next? | First measure. Then consider a cheap second worker server before paying for hosted APIs (privacy is a selling point). |
| D6 | Which offers go live at launch? | Recording to Document, and Story to Book Foundation |
| D7 | Will you time each stage on the next 2–3 jobs? | Yes. Without it there's no defensible price. |
| D8 | Turnaround promise and retention period? | 5–10 working days depending on length; delete audio 30 days after delivery |

### 9.1 Answers (Malachy, 2026-12-21)

The codebase is the reality: where this document disagrees with the repo, HO-089 section 2 is correct.

| ID | Answer |
|---|---|
| D1 | The homepage `#offers` section becomes a carousel in its current positions (card left, list right), with Transcription as an added card. The Business Checkup also routes to it. |
| D2 | Part of the Transcription workflow: one slug, `transcription`, also written into the lead text (HO-089 section 4). |
| D3 | Malachy logs WhatsApp leads through the site form, `source_campaign=wa-direct`. |
| D4 | Direct links with UTMs. |
| D5 | Cap the jobs and run them overnight only. (Differs from the recommendation. The live site is on InMotion; netcup carries the lead API and staging.) |
| D6 | Both offers, on one card. |
| D7 | Yes, time the next 2-3 jobs. "Price on quote" until then. |
| D8 | 3-5 working days (first answered 5-10, changed the same day); delete audio 30 days after delivery. |

## 10. Dispatch plan (after Phase 0)

The roles follow AGENTS.md: Claude designs and reviews, Opencode agents implement.

| Work | Repo / place | Who | Handover |
|---|---|---|---|
| Resource caps, VTT output, intake and delivery checklists, QA-set harness | `~/transcription-kit` and the skill | Claude can do this directly (it's tooling, not tube_sync `src/`) | Update the skill and memory |
| ADR on engine ownership vs F-005 | `tube_sync/docs/decisions/` | Claude (Architect) | ADR-00X |
| Service page template, slug wiring | website repo (`malachy-portfolio`) | Opencode implementation agent | Next HO in that repo, in the HO-063 style (a "do not change" list, RED/GREEN evidence, exact file surface) |
| Privacy notice, page copy, blog posts, Status scripts | WordPress / docs | Claude drafts, the owner approves | n/a |
| Quote sheet | Spreadsheet | Claude drafts once D7 data exists | n/a |

## 11. Prompt to start the next session

> We are launching IMAD's transcription service. Read `tube_sync/docs/handovers/HO_transcription_wordpress_whatsapp_idea.md` first: its section 9 decisions are now answered as follows: [paste answers]. Using the youtube-transcription skill and the netcup server (`ssh -o HostName=100.108.64.27 netcup`), carry out Phase 1 only:
> 1. Add CPU, nice and memory caps to `run_job.sh`. Run a capped 10-minute test job, measure the website's response time before and during it, and report the raw numbers.
> 2. Write the intake checklist, the delivery QA checklist and a quote-sheet skeleton (no prices).
> 3. Draft the privacy and retention text for transcription customers.
> 4. Propose 6–8 public clips for an accent QA set, with links and why each was chosen. Don't download anything until I approve the list.
> 5. Draft the ADR on whether tube_sync F-005 wraps the transcription kit.
>
> Don't touch the website, imad-automation, or tube_sync `src/`. Report evidence, not claims, and list anything blocked.
