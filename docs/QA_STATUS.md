# QA status and ways to run the concierge

Checked 2026-12-23. This is a quick release-readiness check of the public template, not a live Telegram test.

## What was actually checked

| Area | Result | Evidence and limit |
| --- | --- | --- |
| Repository tests | **Pass: 8 sender self-tests, 3 Firecrawl adapter tests, and 2 Telegram logic tests** | `npm test` checks sender helpers, crawler handling, Telegram onboarding, draft, tracker, and deletion. It does not contact Gmail or live Telegram. |
| Public search adapter | **Pass: one keyless search and one page read smoke test** | On 2026-12-23, the Firecrawl adapter returned a public event page with a title, URL and Markdown. This proves the research adapter can call the provider; it does not verify an opportunity or connect a Telegram bot. |
| Codex entry point | **Configured, not rehearsed with a new user** | Root `AGENTS.md` tells Codex to start a contextual intake when the user says “Start.” A fresh user session still needs a manual walkthrough to verify the conversation and profile creation. |
| Google approval sender | **Code and local self-tests present; live account not tested here** | `Code.gs` has a Sheet approval flow, dry run, logs, and a trigger. Each user must install and authorize it in their own Google account and complete a no-send then one-send pilot. |
| Telegram bot | **Runnable draft-only worker; not live tested or deployed** | `bot/` has polling, per-chat private storage, onboarding, search, private draft, manual tracker, pause, and deletion. It still needs a BotFather token, persistent host, and operator test. Gmail connection and external sending are not built. The concept image is illustrative. |

Telegram is technically feasible: Telegram supports a Start interaction, text/files/voice input, buttons, and web login. Those channel features do **not** provide the research runner, Gmail permission, stored profile, schedule, or email sender by themselves. See [Telegram Bot Features](https://core.telegram.org/bots/features) and the [Bot API](https://core.telegram.org/bots/api).

## Telegram release gates

Before inviting a pilot speaker to use the draft-only bot, test `/start`, `/find`, `/draft 1`, `/tracker`, and `/forget` from two private accounts. Check that their profiles stay separate, storage survives a restart, and no email is sent. The following additional gates apply before Telegram can send external outreach:

1. `/start` creates or resumes **only that speaker's** private intake; an unlinked person cannot see another profile.
2. A speaker can correct extracted facts and explicitly clear a claim for public use. Document uploads are not yet supported; adding them must not imply publication permission.
3. Gmail and any other connected account use the speaker's own authorization. Linking a Telegram ID does not confer Gmail access.
4. The bot deduplicates retried updates, preserves a queue/audit log, and can pause future work.
5. An approval is bound to the exact recipient, subject, body, and account; editing any of them revokes approval. A casual “yes” cannot send.
6. One real test pitch travels from source verification to draft, preview, deliberate approval, one send, Gmail Sent receipt, and reply/opt-out handling.
7. Hosting, AI usage, email limits, and optional verification charges are shown before activation. No service silently buys a plan.

The current Apps Script trigger runs under the account that created it, so one owner's script is not a multi-user Gmail sender. A public Telegram product needs a per-user authorization and sending design. See [Google Apps Script installable triggers](https://developers.google.com/apps-script/guides/triggers/installable).

## Other ways to offer it

| Route | Best use | Extra build |
| --- | --- | --- |
| **Codex project (current)** | A technical speaker runs the concierge in Codex and can inspect the source | Rehearse onboarding; connect the user's data; install the existing approval sender if needed |
| **Codex skill or plugin** | Reusable installation for other Codex users without asking them to clone a repository | Package the playbook and any connectors; still requires account authorization and a service for scheduled work |
| **Hosted mobile web app (recommended public entry point)** | One link for any speaker, on phone or desktop; can later also open inside Telegram | Build the shared profile, research runner, login, queue, billing disclosure, scheduler, and per-user email connection |
| **Telegram bot (draft-only pilot)** | Chat-first intake, leads, drafts, and manual tracker | Included worker needs hosting; sharing a profile with Codex and connecting each user's Gmail remain future work |

The web app and Telegram bot can share one backend. That avoids two separate profiles or two independent senders. GitHub is the source repository, not the agent runtime. A Codex skill packages agent instructions; it does not itself provide hosting or credentials. See [OpenAI plugin architecture](https://developers.openai.com/plugins/concepts/plugins).

**Recommended next pilot:** run a private Telegram test with the draft-only worker, then test a new speaker through Codex. Build shared profile and account linking before promising cross-channel continuity or Gmail-based tracking.
