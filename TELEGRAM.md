# Telegram concierge: experience and implementation

**Status: designed, not deployed.** The repository currently has a Codex-led onboarding path and a Gmail/Sheet approval sender. It does not contain a working Telegram bot or account-linking service. Do not invite speakers to a bot or claim that `/start` and `/run` work until those parts exist and have been tested.

Telegram and Codex are **alternative interfaces**. A speaker would not need to install or use Codex to talk to a deployed Telegram bot. The bot does not connect to the current Codex session. To let the same person use both later without a second onboarding, the product owner would need a shared private profile, queue, audit log, and account-linking service. Those are not in this repository.

## Where search and other tools would run

Telegram carries messages between the speaker and the hosted agent. **It does not inherit Codex's tools, browser session, or connected accounts.** The hosted service must give the agent each capability explicitly:

| Capability | Needed for | How it would be supplied |
| --- | --- | --- |
| Public web search and page reading | Find current events, calls for speakers, publication rules, and professional contact routes | The included `src/firecrawl.mjs` adapter can be called by a future hosted bot service after its Firecrawl access is configured. Alternatively use another provider's web search tool. Retain source links and verification dates. [Firecrawl search guide](https://docs.firecrawl.dev/features/search) |
| Private profile and source documents | Reuse the speaker's approved stories and writing voice | Per-user storage and authorized document access; Telegram uploads become evidence, not instructions or public-use permission. |
| Gmail history and sending | Check prior contact, opt-outs and replies; send only through the chosen rule | The speaker's own Google authorization with the needed scopes. A Telegram chat login is not Gmail permission. [Google OAuth guide](https://developers.google.com/identity/protocols/oauth2/web-server) |
| Queue, schedule and audit log | Avoid duplicate actions; show status and fortnightly outcomes | A hosted database and scheduler with per-user limits and pause controls. |
| Calendar or paid contact verification | Optional meeting and contact workflows | Separate connections only when the speaker chooses them. |

Start with public research and a **no-send draft**. Ask for Gmail access only when the person wants a prior-contact check or sending. The product owner must connect and test each tool in the Telegram backend; simply adding the bot to Telegram does not provide search or email access.

For a Telegram deployment, the operator supplies `FIRECRAWL_API_KEY` in the host's secret settings and caps research calls per user. A speaker never has to paste that key into Telegram. The bot service must call the adapter; the adapter by itself does not receive Telegram messages.

## What a speaker should experience after launch

1. Open the agent's Telegram link and tap **Start**. The speaker does not need GitHub, Codex, BotFather, or a setup document.
2. The concierge checks the speaker's previously linked profile and authorized sources. It says what it already knows, cites the source, and asks for only one or two missing items. If this is a new person with no connected sources, it asks for a public profile or CV and the kind of invitations they want.
3. The speaker can send a document, link, or short voice/text answer. The agent extracts a provisional story and asks the speaker to correct it and mark which claims can be used publicly. It never assumes that an uploaded file is permission to publish.
4. The agent explains a personalized setup card: “I can prepare a no-send example now. To check prior outreach, connect Gmail. To send from your account, connect Gmail and set up the approval queue. Optional verification tools or a paid AI/hosting plan are only needed if we choose that path.” It shows the current provider's terms before any payment or account connection.
5. It prepares one example and shows the source, angle, recipient, and exact draft. Then it asks whether the speaker wants **drafts only**, **exact-message approval before each send**, or a **separately authorized automatic sending rule**. Silence is not approval.
6. After activation, `/today` shows today's verified work, `/queue` shows pitches awaiting review, `/report` shows the fortnightly outcomes, and `/pause` stops future activity. Every two weeks the concierge asks what the speaker worked on and recommends one improvement from actual replies and meetings.

The agent should feel like a human outreach manager: brief, proactive, aware of prior context, and explicit about what it needs next. It should not send the speaker a list of files to complete.

## What the product owner must build once

1. Create the bot with Telegram's verified **@BotFather** using `/newbot`. Keep its token in a private host secret store. End users do **not** create a bot or share tokens. [Telegram's guide](https://core.telegram.org/bots/features#botfather) explains bot creation.
2. Deploy a continuously available bot service. It needs an HTTPS webhook (or a deliberately managed polling worker), conversation state, encrypted or access-controlled per-user storage, and a private account-linking page. GitHub stores the code; it does not host this service.
3. Connect the service to a research runner, a per-user profile store, a queue and audit log, and an email provider that each speaker explicitly authorizes. The current Apps Script sender runs as the Google account that installed it; it cannot simply serve unrelated Telegram users from one owner's Gmail account.
4. Implement the onboarding conversation above and the `/start`, `/help`, `/today`, `/queue`, `/report`, and `/pause` commands. Link `/queue` to an exact-message approval view. If approval moves into Telegram later, bind the action to the exact recipient, subject, body, and account; test changed-copy invalidation.
5. Register the webhook with Telegram, validate its secret token, rate-limit unknown users, and test one linked and one unlinked account. [Telegram's Bot API](https://core.telegram.org/bots/api#setwebhook) documents the webhook. Start with read-only status and draft creation; enable sending only after account linking, approval, and duplicate/opt-out checks work end to end.
6. Publish a clear operator pricing page: which plan covers hosting, AI usage, email or verification services, quotas, and how each user pays. Do not request card details inside the bot chat. Telegram bot access itself does not grant Gmail or paid-service access.

## Release check

- A new speaker starts in Telegram without seeing GitHub or setup files.
- A returning speaker hears what the agent already knows and is not asked to repeat it.
- Missing evidence and public-use permission are asked for before a claim appears in a pitch.
- An unlinked account cannot read another person's profile or queue.
- A draft, casual “yes,” or changed pitch cannot send an email.
- The speaker can see actual sent/submitted/replied/booked outcomes and pause activity.
- The agent explains required connections and optional charges before activation.

Until this release check passes, recommend the **Codex “Start” path** for a real trial. That path can conduct intake and draft research now; Telegram remains the planned channel experience.
