# Speaker outreach agent template

A reusable starting point for finding credible speaking and writing opportunities, drafting a specific pitch, and sending it after the account owner reviews the exact copy. The repository contains no real biography, contacts, customer data, message history, or credentials.

**Start with [ONBOARDING.md](ONBOARDING.md).** It asks for the speaker's goals, evidence, public-use boundaries, writing examples, and send preferences before any outreach is prepared. [PROFILE_TEMPLATE.md](PROFILE_TEMPLATE.md) is the private profile to complete. [TELEGRAM.md](TELEGRAM.md) explains the optional messaging path and what is still to be built.

## What runs where

| Part | Purpose | Where it runs |
| --- | --- | --- |
| Codex research task | Finds one opportunity, checks sources and prior contact, drafts a pitch, and writes an unapproved queue row | Local Codex with local files, or a hosted task with a private connected profile |
| Google Sheet | Holds proposed pitches, approval state, and the send log | The speaker's Google account |
| Google Apps Script | Emails an exact preview, checks approval and duplicates, sends at most one approved email per day, and checks replies | Google's cloud, even when a laptop is off |
| GitHub | Stores this reusable source | GitHub is source control, not the running agent |
| Telegram | Potential chat interface for status and requests | Requires a separate bot adapter; this repository does not yet include one |

The research instructions are in [CODEX_AUTOMATION_PROMPT.md](CODEX_AUTOMATION_PROMPT.md). The sender is in Code.gs. The two are intentionally separate: a research task never approves its own draft. A personal cloud task that sends directly is a different operating mode and must not run alongside this approval sender.

## Approval flow

    Verified opportunity → unapproved Sheet row → exact preview emailed to owner
    → owner reviews and checks Approved in Sheet → cloud trigger sends
    → Gmail Sent and Outreach Log show the result

Editing the recipient or message resets approval. Replying “approve” to the preview email does not approve it. Follow-ups are disabled in this version.

## Quick start

1. Complete the private profile and evidence checklist in [ONBOARDING.md](ONBOARDING.md). Do not commit the completed profile or uploaded materials.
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
