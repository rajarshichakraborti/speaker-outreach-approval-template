# Speaker outreach concierge template

A reusable starting point for an outreach concierge that learns a speaker's work, finds credible opportunities, drafts specific pitches, and sends only through the configured review path. The repository contains no real biography, contacts, customer data, message history, or credentials.

**Free to use, modify, and share under the [MIT License](LICENSE).** Keep the license notice with substantial copies. You do not need a paid account to read or reuse this repository. Running it through Codex, a hosted AI model, Firecrawl, email, or Telegram hosting may require the provider's account, credits, or plan; review those terms before enabling a scheduled run.

**For a Codex user:** open this repository in Codex and say **“Start.”** [AGENTS.md](AGENTS.md) tells Codex to inspect available context, say what it already knows, ask only for missing information, explain required connections and possible costs, save a private profile, and prepare one no-send example. The user does not need to copy instructions or fill files. [ONBOARDING.md](ONBOARDING.md) is the agent's internal playbook. A runnable draft-only Telegram bot is now included; see [TELEGRAM.md](TELEGRAM.md). It has not been deployed or connected to Gmail.

The rest of this README is for the person **operating or building** the agent. A Telegram speaker should only open the bot and tap Start after the operator hosts it; the operator handles the bot and hosting setup.

For a release-readiness check and other ways to offer the agent, see [QA status and runtime options](docs/QA_STATUS.md).

## Where does a person run it?

**Choose one interface. You do not need both Codex and Telegram. They are not connected today.**

| Path | What the speaker does | What exists today |
| --- | --- | --- |
| **Codex** | Opens this repository in Codex and says “Start” | Conversational instructions for onboarding and research; a private profile can be kept in the local project |
| **Telegram** | Opens the bot link after an operator hosts it, then taps Start | A draft-only bot and manual tracker are included. No public deployment, Gmail connection, or Telegram-to-Codex sync yet |
| **GitHub** | Gets or reviews the source if using Codex | Stores files; it is not a chat interface or a running outreach agent |

The current approval sender is a separate Google Apps Script in the speaker's Google account. A future Telegram service could use the **same private profile and queue** as the Codex path after account linking, so a person could switch interfaces without repeating onboarding. That shared service has not been implemented; do not imply that the two paths already sync.

```mermaid
flowchart LR
    GH[GitHub source] --> CX[Codex chat: available]
    CX --> PQ[Private profile and approval queue]
    PQ --> AS[Google Apps Script: approved sending]
    TG[Telegram chat: runnable draft-only bot] --> TL[Private manual tracker]
```

### Example screens

These are **illustrative mockups**, not captured product screens. The Codex example shows the intended first conversation; the Telegram example is a design concept and does not show the current running bot.

![Illustrative Codex onboarding conversation](docs/images/codex-onboarding-example.png)

![Telegram concierge concept; interface mockup, not a live screenshot](docs/images/telegram-concept.png)

These two email images are recreated from actual outreach messages with addresses removed. The first shows an approval preview sent to the owner; the second shows a pitch that was sent. They are labelled reconstructions, not raw Gmail screenshots or proof of an automated Telegram flow.

![Recreated approval preview from a real outreach email](docs/images/approval-preview-recreated.png)

![Recreated sent pitch from a real outreach email](docs/images/sent-pitch-recreated.png)

## What runs where

| Part | Purpose | Where it runs |
| --- | --- | --- |
| Codex research task | Finds one opportunity, checks sources and prior contact, drafts a pitch, and writes an unapproved queue row | Local Codex with local files, or a hosted task with a private connected profile |
| Google Sheet | Holds proposed pitches, approval state, and the send log | The speaker's Google account |
| Google Apps Script | Emails an exact preview, checks approval and duplicates, sends at most one approved email per day, and checks replies | Google's cloud, even when a laptop is off |
| GitHub | Stores this reusable source | GitHub is source control, not the running agent |
| Telegram | Conversational intake, public lead search, private drafts, manual tracker | Runnable polling worker included; requires BotFather token, always-on host, and persistent storage |

## Public web research with Firecrawl

The package includes a small, reusable Firecrawl adapter in `src/firecrawl.mjs`. It can search public pages and read a known organizer page as Markdown. Codex can use an already connected Firecrawl tool or run the CLI below. The Telegram worker calls it when the operator configures `FIRECRAWL_API_KEY`.

```bash
npm run research -- search "AI product management call for speakers" --limit 5
npm run research -- scrape "https://example.org/call-for-speakers"
```

Firecrawl currently documents a limited keyless trial. For ongoing use, create a Firecrawl account and place `FIRECRAWL_API_KEY` in the **private environment of the running service**, not in GitHub or a chat. Search and page scraping can consume credits; keep results small and check [Firecrawl's current search and cost guidance](https://docs.firecrawl.dev/features/search) before a hosted schedule is enabled. Search results are leads, not verified opportunities: the agent still reads the primary page, checks the date and organizer, and checks prior outreach before drafting. The adapter does not access Gmail, send email, or start a crawl of an entire site.

The research instructions are in [CODEX_AUTOMATION_PROMPT.md](CODEX_AUTOMATION_PROMPT.md). The sender is in Code.gs. The two are intentionally separate: a research task never approves its own draft. The current sender supports exact-message Sheet approval; a direct automatic sending option would require a separate, explicit implementation and authorization. A personal cloud task that sends directly is a different operating mode and must not run alongside this approval sender.

## Approval flow

    Verified opportunity → unapproved Sheet row → exact preview emailed to owner
    → owner reviews and checks Approved in Sheet → cloud trigger sends
    → Gmail Sent and Outreach Log show the result

Editing the recipient or message resets approval. Replying “approve” to the preview email does not approve it. Follow-ups are disabled in this version.

## Quick start

1. Open the repository in Codex and say “Start.” Answer the questions Codex asks. It creates a private `PROFILE.md`; do not commit that file or uploaded materials.
2. Create a Google Sheet in the sending account. Open Extensions → Apps Script and copy Code.gs, Tests.gs, and appsscript.json into that project. Enable manifest editing in Project Settings.
3. Replace the sender placeholders with the speaker's public name, role, profile link, and timezone near the top of Code.gs. Run setupOutreachSheet from the bound Sheet and grant its Gmail, Sheets, and trigger permissions in the account that will send.
4. Reload the Sheet and run Outreach Automation → Run self-tests. With DRY_RUN true, replace the example row with one real, verified opportunity and run Preview next actions and Run daily workflow now. Inspect the preview email and Outreach Log.
5. After the owner has reviewed the exact copy, set DRY_RUN false and install the hourly cloud trigger. Keep every other sender for this account paused.
6. Run the Codex research task with the private profile and connected Gmail and Sheet. Its only external write is an unapproved queue row.

To stop sending, remove the hourly trigger or restore DRY_RUN true. See [ONBOARDING.md](ONBOARDING.md) for the full setup, review and two-week learning loop.

## Safety defaults

- A current primary source, verified professional contact, and recent verification date are required.
- Example addresses, placeholder copy, and rows marked Do Not Contact cannot send.
- Approval is tied to the exact recipient, opportunity, source, angle, subject, and body.
- Gmail Sent is checked for duplicate contact; replies and stop requests block later action.
- At most one new external email and one internal approval request are processed per day.
- No automatic follow-ups. Every decision is written to Outreach Log.

DRY_RUN true prevents external outreach but may send the preview to the account owner. The person approving a row remains responsible for the source, claims, recipient, confidentiality, and publication's AI-use rules.

## Tests

Run npm test locally. Tests do not send email or install the Google trigger.
