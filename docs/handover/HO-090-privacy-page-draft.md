---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-090 — Privacy page draft for Malachy's approval
date: 2026-12-21
from: Claude Code (coordinator)
to: Malachy (approval)
status: DRAFT — not published; `[CONFIRM]` items need Malachy
priority: HIGH (blocks the production launch of /transcription/, HO-089 §9.1)
---

This is a working draft based on what the code does. It is not legal advice. Check it against the ICO's guidance
for small organisations before publishing.

## 1. What the site does today — CONFIRMED (code and production, 2026-12-21)

| Data | Where it goes | Source |
|---|---|---|
| Contact form: name, email, message, campaign | `leads` table on the netcup server, Telegram alert, email | `contact.js`, `imad-automation/app/main.py`, `contact-handler.php` |
| Discovery form | Email | `contact.js`, `contact-handler.php` |
| Chatbot messages | opencode.ai (model `deepseek-v4-flash-free`) when the bot needs AI; up to 500 excerpts of 200 characters kept in WordPress | `ai-chat-bot.php` `call_opencode_api()`, `log_nearmiss()` |
| Chatbot leads: name, email, note | Email, Telegram, last 200 kept in WordPress | `ai-chat-bot.php` `log_lead()` |
| `/r/` campaign links: IP address, browser details | `clicks` table on the netcup server | `imad-automation/app/main.py` |
| Rate limiting: hash of the IP address | WordPress, about 1 hour | `contact-handler.php`, `ai-chat-bot.php` |
| Theme choice, chat session, checkup answers | The visitor's own browser only | `theme-toggle.js`, `ai-chat-bot.js`, `business-checkup.js` |
| Fonts | Loaded from Google, which receives the visitor's IP address | `header.php` |

No analytics or advertising scripts were found in the theme, and the production homepage set no cookies when fetched.
**Nothing in the code deletes leads, clicks or chatbot logs by age.** Any retention period on the page is a manual job
until that is built.

## 2. Page text

# Privacy

Last updated: [CONFIRM: publication date]

## Who we are

IMAD Consulting is run by Malachy Egbuna, a freelancer. [CONFIRM: country he works from.] For anything
about your data, email malachy.egbuna@imadconsulting.co.uk.

## When you contact us

If you use a form on this site, we collect your name, your contact details and what you tell us, plus the campaign link
you came from if there was one. We use this to reply, to prepare a quote and to follow up. If you message us on WhatsApp,
we may record your number and enquiry in the same list.

Our legal basis is taking steps you asked for before entering a contract, and our legitimate interest in answering enquiries.

We keep enquiries that don't become work for 12 months, then delete them.

## The chat assistant

Messages you type into the chat assistant may be sent to an outside AI provider (OpenCode) to write a reply. We also keep
short excerpts to improve the answers. Please don't type sensitive information into the chat. If you leave your details
there, we handle them like any other enquiry.

## Recordings you send for transcription

- **What we use them for.** Only to produce the documents you ordered.
- **Where they are processed.** Your audio is transcribed on a server we rent and manage. We don't send the audio to an
  outside AI service.
- **AI help with writing.** To prepare your documents, we may use Claude, an AI service from Anthropic, on the transcript
  text. [CONFIRM once checked: Our account is set so this text is not used to train AI models.] If you don't want this, tell
  us before we start.
- **Who hears them.** A person listens to parts of the recording to check the transcript.
- **How long we keep them.** We delete the audio 30 days after delivery. We keep the finished documents for
  30 days too, in case you need another copy.
- **Sensitive content.** Recordings can mention health, faith or other private matters. We ask for your explicit consent
  before we start, and you can withdraw it at any time.
- **Other people in the recording.** Please only send recordings you own or have permission to share. You are responsible
  for telling the people in them.
- **Publicity.** We never publish or quote your recording or documents without your written permission.

If you send files through WhatsApp, YouTube or Google Drive, those services handle them under their own terms.

## Who else handles your data

We don't sell your data. These companies help us run the service: InMotion Hosting (website), Netcup (server for enquiries
and transcription), Cloudflare (site security and delivery), Telegram (alerts to us about new enquiries), our email
provider, OpenCode (chat assistant), Anthropic (AI help with documents), Cal.com (if you book a call) and Google (fonts). Some of them may
process data outside the UK. [CONFIRM: the safeguard each one relies on.]

## Campaign links

Some links in our posts and QR codes go through our own server, which records your IP address, browser type and which link
you used, so we can see which posts work. We keep this for 12 months.

## Cookies and browser storage

We don't use advertising or analytics cookies. Your browser stores your light or dark theme choice, your chat session and
your Business Checkup answers so those features work. Checkup answers stay in your browser.

## Your rights

You can ask us for a copy of your data, or ask us to correct it, delete it, limit how we use it or stop using it. Email us
and we'll reply within one month. If you're unhappy with our answer, you can complain to the Information Commissioner's
Office at ico.org.uk.

## 3. Malachy's answers (2026-12-21) and what is still OPEN

1. **Business details.** ANSWERED: nomad freelancer, not based in Manchester; no ICO registration, no postal address. The
   email provider's name is not needed on the page. Malachy's view is that this removes the need for the ICO fee and an
   address. NOT CONFIRMED: the ICO's fee FAQ says it considers non-payment by overseas controllers case by case, which
   is not an exemption. What decides it is where he is established and whether he sells to people in the UK (the site
   prices in pounds on a .co.uk domain), not the wording on the site. OPEN: which country he is established in, then the
   ICO self-assessment (https://ico.org.uk/fee-self-assessment). UPDATE: Malachy is not registered in the UK in any form and
   takes work through Fiverr, Freelancer.com and Upwork. Still OPEN: the country he lives and works from. No ICO number or address goes on the page meanwhile.
2. **AI on client text.** Malachy named the project's agents: Claude (architect), DeepSeek V4.1 Flash (reviewer), MiMo V2.6
   Flash (builder), MiMo V2.6 Pro (front end). RULING: if a provider trains on our conversations, clients are told.
   DECISION: client recordings and transcripts never go to DeepSeek or MiMo; those agents work on site code only. OPEN:
   confirm this, and the Claude setting in §3.1.
3. **Retention.** RULING: yes, 12 months (enquiries, campaign clicks) and 30 days (audio, finished documents), by hand for now.

### 3.1 What the providers say (read 2026-12-21)

| Provider / model | Trains on our text? | Source |
|---|---|---|
| Claude, personal plan (Free, Pro, Max, Ultra) | **Yes if the model-improvement setting is on**, Claude Code included. Kept 5 years if on, 30 days if off. Flagged chats and `/feedback` reports are exceptions. Setting: claude.ai/settings/data-privacy-controls | code.claude.com/docs/en/data-usage; privacy.claude.com article 10023580 |
| Claude, Team/Enterprise/API | No, unless opted in. 30 days | code.claude.com/docs/en/data-usage |
| DeepSeek V4.1 Flash Free, through OpenCode Zen | No. Zero retention | opencode.ai/docs/zen |
| DeepSeek V4.1 Flash paid, through OpenCode Zen | Not named individually; the page's general no-training, zero-retention rule appears to cover it | opencode.ai/docs/zen |
| MiMo V2.6 Flash and Pro, through OpenCode **Go** (what `opencode.json` uses) | Zero retention. Training status is not on that page; it links to opencode.ai/console/go#privacy (not read). By default, Go blocks paid endpoints that train on request data | opencode.ai/docs/go |
| DeepSeek V4.1 Flash 1214, through OpenCode Go | Zero retention, but the agreement is renewed monthly and the current one runs to 31 December 2026. Off unless "Global" regions is selected | opencode.ai/docs/go |
| MiMo V2.6 Flash **Free**, through OpenCode Zen | **Not stated.** Avoid for anything private | opencode.ai/docs/zen |

Claude Code also keeps session transcripts in plain text on the machine for 30 days by default, so client text used in a
session stays under `~/.claude/projects/` for that long.

### 3.2 Chatbot finding — CONFIRMED on staging

One test question to each site returned only the "Reach me through my contact form" fallback. The staging log shows
HTTP 401 `api_key_expired` from OpenCode. Production shows the same fallback; its log was not read. A new key alone may not
fix it: the code asks for `deepseek-v4-flash-free`, which is no longer in OpenCode's model list, and OpenCode says its free
chat models require OpenCode itself. A paid model such as `deepseek-v4.1-flash` is the likely replacement. Separate piece
of work; needs Malachy's key and go-ahead.

## 4. Publishing (after approval)

Publish at `/privacy-policy/` (WordPress has a draft on staging, page ID 3, holding only the default suggested text). Link it
from the footer and next to the contact form, on staging first.
