# Speaker outreach approval template

This is a reusable, **data-free** package for researching speaking and writing opportunities and sending reviewed outreach. No real biography, contacts, metrics, customer data, credentials, or message history are included.

The package has two parts:

1. `CODEX_AUTOMATION_PROMPT.md` tells a Codex or hosted ChatGPT task how to research and draft one opportunity. The task must leave the queue row unapproved.
2. `Code.gs` runs in Google Apps Script, independently of a laptop. It emails the account owner an exact preview, waits for approval in the linked Google Sheet, sends at most one approved new email per day, and checks for replies.

GitHub stores the template; it does **not** run the automation by itself.

## Approval flow

```text
Verified opportunity → Draft queue row → Preview email to account owner
→ Owner checks Approved in Google Sheet → Hourly cloud run → One external send
```

Changing the recipient or copy resets approval. Replying “approve” to the preview email does not approve it. Follow-ups are disabled in this version and need separate review.

## Install

1. Copy `PROFILE_TEMPLATE.md` to a private `PROFILE.md` and complete it. Do not commit it.
2. Create a Google Sheet, open **Extensions → Apps Script**, and copy `Code.gs`, `Tests.gs`, and `appsscript.json` into the project. Enable manifest editing in Apps Script Project Settings.
3. Set `SENDER_NAME`, `SENDER_ROLE`, `LINKEDIN_URL`, and `TIMEZONE` near the top of `Code.gs`. Match the manifest timezone. Defaults are neutral placeholders.
4. Run `setupOutreachSheet` and grant Gmail, Sheets, and trigger permissions in the account that will send. Reload the Sheet and run **Outreach Automation → Run self-tests**.
5. Replace the example row with a real, verified opportunity and exact email. With `DRY_RUN: true`, run **Preview next actions** and **Run daily workflow now**. Check the preview email and **Outreach Log**.
6. When the preview is correct, set `DRY_RUN: false` and choose **Install hourly cloud trigger**. The trigger runs on Google's servers even when the laptop is off. Its timing is approximate.
7. Run the research task with its private profile and connected Gmail/Sheet access. If it cannot write to the Sheet, it should return a reviewable row for manual entry.
8. Turn off any older sender automation before allowing this one to send, so two systems cannot contact the same audience independently.

To stop the hosted sender, choose **Remove hourly cloud trigger** or restore `DRY_RUN: true`.

## Guardrails

- Each new email needs a public source URL and a recent verification date.
- The recipient must be a verified professional contact; example addresses and placeholder copy cannot send.
- A SHA-256 fingerprint ties approval to the recipient, opportunity, source, angle, subject, and body.
- Gmail Sent is checked before contacting a recipient.
- `Do Not Contact` prevents a send. Replies and stop signals stop later action.
- At most one new external email and one internal approval request are processed per day.
- No automatic follow-ups.
- Every decision is written to **Outreach Log**.

`DRY_RUN: true` stops external outreach; it may still send the internal approval preview to the account owner. This template automates queue execution, not source verification or editorial judgment. Review the proposed source, claims, recipient, and publication's AI policy before checking **Approved**.

## Local test

Run `npm test`. The self-tests cover email parsing, stop signals, placeholder rejection, and invalidation of approval when the recipient or copy changes.
