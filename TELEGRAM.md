# Telegram path

**Status: planned, not implemented.** The code in this repository sends approval previews by Gmail and accepts approval in Google Sheets. It has no Telegram bot, webhook, account linking, or Telegram approval command. Following the steps below prepares a Telegram pilot; it does not make this repository's sender respond to Telegram messages.

## The first useful experience

Keep the Sheet as the source of truth. A Telegram companion could let a speaker ask for today's researched opportunities, see what was sent or replied to, request a new topic, and receive the two-week review. For the first version, a Telegram message would link to the exact Sheet row for approval. The bot must not treat a casual “yes” as permission to send.

Proposed commands, **not available yet**:

| Command | Proposed response |
| --- | --- |
| /start | Explains the agent and opens private account linking |
| /today | Shows the newest verified opportunity and its source |
| /queue | Shows pending pitches and links to their exact Sheet rows |
| /report | Shows the latest two-week outcomes and one suggested improvement |
| /pause | Requests a pause of future research or sending, with confirmation of the changed state |

Keep message previews short and avoid private customer details in Telegram notifications. A richer web or Sheet view should show the full pitch and source.

## Set up a private pilot

1. In Telegram, open the verified **@BotFather** account and use /newbot. Choose the bot's display name and a username ending in bot. BotFather gives you a token. Store it in the private secrets store of the service that will run the bot; **never** put it in GitHub, PROFILE.md, a screenshot, or a chat with this agent. [Telegram's BotFather guide](https://core.telegram.org/bots/features#botfather) describes this process.
2. Build and deploy a separate bot adapter on a service with a public HTTPS endpoint. The adapter receives Telegram updates and reads only the authorized speaker's status from the outreach Sheet or application database. The Apps Script in this repository has no such endpoint.
3. Register that endpoint with Telegram's setWebhook and use its secret-token header. Validate the header and ignore unknown update types. Telegram documents the [webhook and secret token](https://core.telegram.org/bots/api#setwebhook).
4. Send /start to the bot from your own Telegram account. Pair that Telegram account to your outreach account through a short-lived sign-in link in a private web page. Do not trust a typed name or username as proof of account ownership.
5. Start with **read-only** commands: /today, /queue, and /report. Test with a second, unlinked Telegram account to make sure it cannot read the first speaker's data.
6. If you later add Telegram approval, require a one-time action tied to the exact recipient, subject, body fingerprint, and account. Show the full copy before approval and verify the Google Sheet or database records the resulting state. Keep the existing Gmail/Sheet approval flow until this has been tested end to end.

For a public version used by other speakers, each person needs their **own** profile, consent, account connection, queue, send limit, and data access boundary. No user's Gmail credentials or bot token should be shared with another user. Telegram is a convenient front door; the agent's history, permissions, and audit log need to live in a separate service.

Telegram bots use an HTTPS [Bot API](https://core.telegram.org/bots/api). A person normally starts the conversation with the bot; do not use this channel to message people who have not opted in. If a webhook is configured, Telegram says getUpdates polling is unavailable until the webhook is removed.

### What the bot implementation needs

The future adapter needs server code for the webhook, a private token store, account linking, per-user access checks, Sheet or database access, the command handlers, and tests for an unlinked user and a changed pitch. A service that can host an HTTPS endpoint is required for webhook mode; GitHub by itself stores code and runs jobs, but does not host that endpoint. The bot owner supplies the BotFather token **directly to the chosen host's secret settings** and grants their own data connection during onboarding. They do not upload the token, inbox export, or customer documents to this repository.

## Release check

- A new user can finish onboarding without placing private data in GitHub.
- An unlinked Telegram user sees no outreach data.
- The bot can show a verified source, current queue status, and actual Sent or submission receipt.
- A draft cannot send because of a Telegram reply alone.
- A user can pause notifications and future activity and see that state confirmed.
- The two-week report distinguishes pitches, replies, meetings, and published work.
