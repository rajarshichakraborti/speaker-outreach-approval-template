# Telegram concierge: runnable draft-only pilot

The repository now includes a **working polling bot** in `bot/`. One operator creates and hosts it; speakers only open its Telegram link and tap Start. The bot asks for a name, work, target audience, one public example, geography, and permission to use that example in a **draft shown only to the speaker**. If model drafting is enabled, the supplied profile details and public page content are sent to the model provider. It can search public pages with Firecrawl, draft a pitch with an optional model, and keep a private per-chat tracker. It **does not connect to Gmail, send email, submit forms, or run on a schedule**. There is no public bot link until an operator creates and starts one.

## For a speaker

1. Open the bot link the operator gives you and tap **Start**.
2. Answer its questions in the chat. Send `/profile` to see what it remembers.
3. Send `/find` for possible calls and `/draft 1` for a private proposal. Check the organizer page, deadline, recipient, and claims yourself; search results are leads, not confirmed openings.
4. Use `/tracker` to see who is found, drafted, contacted, replied, or booked. Use `/mark 1 contacted` after you have actually contacted that opportunity. These are manual notes; the bot has not checked your inbox.
5. Send `/pause` to stop work or `/forget` to remove your stored profile, leads, and drafts. Do not paste secrets, customer exports, or private contact lists into the chat.

Codex is **not required** for speakers using a hosted Telegram bot. Telegram and Codex profiles do not yet sync.

## For the operator: make one bot for everyone

1. In Telegram, talk to the verified [@BotFather](https://t.me/BotFather) and send `/newbot`. Choose the name and username, then copy the token into your host's **private environment variable** `TELEGRAM_BOT_TOKEN`. Never put the token in GitHub, an issue, or a chat. End users do not need their own BotFather token. [Telegram's setup guide](https://core.telegram.org/bots/features#botfather).
2. Run `npm test`, then `npm run telegram` on an always-on Node 22 service. You can try it locally first. A `Dockerfile` is included so a host can build the worker from GitHub. The bot uses Telegram's `getUpdates` polling API, so it does not need a public URL. Run **one copy only** for a given token; a webhook cannot be active at the same time. [Telegram Bot API](https://core.telegram.org/bots/api#getupdates).
3. Set `FIRECRAWL_API_KEY` in the host if you want `/find` to search. Set `OPENAI_API_KEY` if you want model-written pitches. If no model key is set, the bot creates a simple structured template. These are operator costs, if any, under those providers' terms. The speaker does not install either service. `OPENAI_MODEL` can override the default model.
4. Set `BOT_DATA_FILE` to a path on persistent storage, for example `/data/telegram-state.json`, and mount a private persistent volume at `/data`. The local default is `data/telegram-state.json`, which Git ignores. The file contains chat profiles, drafts, and tracker entries; back it up and limit host access. Do not use an ephemeral container filesystem for real users.
5. Open `https://t.me/<your_bot_username>` on a second Telegram account and complete `/start`, `/find`, `/draft 1`, `/tracker`, and `/forget`. Check that no external message was sent. Share the bot link only after this test.

Example environment variable names (fill them **in the host's secret settings**, not in this file):

```text
TELEGRAM_BOT_TOKEN
BOT_DATA_FILE=/data/telegram-state.json
FIRECRAWL_API_KEY
OPENAI_API_KEY
OPENAI_MODEL
```

GitHub stores the code. It does not run the bot. A small always-on worker host with persistent storage is enough for this pilot. The [Railway variables guide](https://docs.railway.com/variables) and [persistent-storage guidance](https://docs.railway.com/templates/best-practices) are examples of how a host handles secrets and data volumes. A hosted service may have charges; confirm current terms before launch.

## Gmail and a fuller outreach tracker

The bot's `/tracker` is a **manual private ledger**, not a Gmail sync. The repository's existing Google Apps Script and Sheet approval sender is a separate, single-account path. Do not point several speakers at one owner's Gmail account.

To add per-speaker Gmail checks, the operator must build a Google account-linking flow: each speaker grants access on Google's own consent page, the service stores refresh tokens securely, checks Sent and replies, and reconciles that history with the tracker. This is a product release step, not a Telegram setting. [Google's OAuth web-server guide](https://developers.google.com/identity/protocols/oauth2/web-server) describes consent and offline access; [Gmail's scope guide](https://developers.google.com/workspace/gmail/api/auth/scopes) explains verification and security requirements for public apps. Until that is built and approved, a tracker status means **the speaker entered it manually**.

Sending on behalf of users is a further step: each user must separately authorize their sending account and choose a review rule. The current bot never sends an email or approves its own pitch. The next pilot is read-only Gmail reconciliation for a small set of test users, then exact-message approval, duplicate and opt-out checks, and an audit log before any external send.

## Current release check

- The chat onboarding, search hook, private draft, manual tracker, pause, and deletion logic pass local automated tests.
- Live Telegram operation has **not been tested** because no BotFather token or persistent host has been connected.
- Gmail sync, attachments, scheduling, automatic outreach, and Codex profile sync are **not built**.
