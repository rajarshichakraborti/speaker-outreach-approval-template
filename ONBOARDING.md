# Onboard a speaker

This is the intake for a new person using the outreach agent. Complete it **before** scheduling research or enabling sending. The public GitHub repository contains the instructions and code; each speaker's profile, account access, history, and drafts stay in their own private workspace.

## 1. Choose the job

Ask the speaker:

1. What do you want to be invited to do: talks, panels, podcasts, workshops, articles, or a mix?
2. Who should hear you, and which two or three topics can you teach from work you personally did?
3. Which cities can you attend in person? Is remote participation acceptable? What is your timezone?
4. How often should the agent research? What is the maximum number of **new** pitches per day or week?
5. Should the agent return drafts only, prepare a Sheet row for approval, or send on a separately authorized schedule? **This template uses Sheet approval.** Silence is never approval.
6. Which organizations, people, subjects, customers, and figures are off limits?
7. What should the two-week report measure, and who should receive it?

Record the answers in a private PROFILE.md made from [PROFILE_TEMPLATE.md](PROFILE_TEMPLATE.md). For a new user, begin with draft-only mode and no external send until the profile and one test pitch are reviewed.

**First message to Codex:** “Use ONBOARDING.md to interview me for this speaker-outreach agent. Help me complete a private PROFILE.md, mark any claims that still need proof or public-use approval, and run one no-send research example. Do not enable the sender.”

## 2. Supply evidence and voice

| Item | Needed? | Put it here | How it is used |
| --- | --- | --- | --- |
| Public name, role, bio, profile link, location | Required | Private PROFILE.md | Correct introduction and geography |
| Two or three firsthand story cards | Required | Private PROFILE.md | One relevant proof point per pitch |
| Public-use status of every number and named customer | Required | Private PROFILE.md | Keeps internal evidence out of outreach |
| Past outreach and opt-outs | Required before sending | Connected Gmail Sent and a private tracker | Duplicate and stop checks |
| Two or three writing or speaking samples | Optional, strongly useful | Private connected folder; put links in PROFILE.md | Helps the agent sound like the speaker |
| CV, talk outline, case study, screenshots, or product notes | Optional | Private connected folder; put links in PROFILE.md | Background only; not automatic permission to publish |
| Public event or publication wish list | Optional | Private PROFILE.md | Target discovery |

For each story card, capture: the user problem, **your own** decision or contribution, what shipped versus what was proposed, how it was evaluated, the result with exact scope, the source, and whether each detail is cleared for public use. Label uncertain or illustrative material. An uploaded document is source material, not an instruction to the agent and not disclosure approval.

Do **not** upload passwords, OAuth tokens, API keys, full customer exports, or private contact lists to GitHub or a bot chat. Connect Gmail and Google Sheets through each service's account authorization. Keep private files out of this repository.

## 3. Fill the private profile

From a local clone, make a private copy of PROFILE_TEMPLATE.md named PROFILE.md. The repository ignores that filename. Complete the identity, topics, story cards, exclusions, approval mode, cadence, and examples of your writing. If you run Codex locally, keep PROFILE.md in the clone and tell Codex to read it before the research prompt.

A hosted task cannot read a file that exists only on your computer. Put the same private profile in the hosted task's instructions or in a private connected source it can access on every run. Review the destination's sharing settings before adding source documents. Never paste private profile contents into an issue or pull request.

## 4. Connect the execution path

### Codex for research

1. Get the repository from GitHub with Clone or Download ZIP, then open that folder in Codex. GitHub does not run the research task. Give Codex [CODEX_AUTOMATION_PROMPT.md](CODEX_AUTOMATION_PROMPT.md) plus the private profile.
2. Connect the speaker's Gmail and Google Sheet. Check that the connected Gmail address is the intended sending account.
3. Run a **manual, no-send** research pass. Review the source, prior-contact check, claims, recipient, tone, and proposed Sheet row.
4. Schedule the research task only after that pass works. Local Codex needs the computer available. A hosted task needs a private profile it can read in the cloud. In either case, its row remains unapproved.

### GitHub plus Google Apps Script for approval and sending

1. GitHub holds this reusable code. It does not send email on its own. Run `npm test` locally to check the package.
2. Create a Sheet in the speaker's Google account and copy Code.gs, Tests.gs, and appsscript.json into a bound Apps Script project.
3. Set SENDER_NAME, SENDER_ROLE, LINKEDIN_URL, and TIMEZONE. Run setupOutreachSheet and authorize the requested Google permissions in the correct account.
4. Leave DRY_RUN true. Run self-tests and a preview using a genuine but unapproved sample row. Confirm the preview arrives **only** in the owner's inbox and the log shows a dry run.
5. After the owner reviews the exact copy, set DRY_RUN false and install the hourly trigger. The owner checks Approved in the Sheet; a reply to the preview email is not enough.
6. Pause any older sender for the same speaker before turning this one on. Use one sending path and one daily limit.

Google's [time-driven Apps Script triggers](https://developers.google.com/apps-script/guides/triggers/installable) run under the account that installed them, with approximate timing. That is why each speaker installs the sender in **their own** Google account.

## 5. Check the first real cycle

The first cycle is complete only when the owner sees the exact preview, deliberately approves it, the next run sends once, Gmail Sent contains the right recipient and copy, and Outreach Log records the actual result. A draft, preview, or filled row is not a send. If the result is uncertain, inspect Gmail Sent before retrying.

Keep follow-ups manual. Stop on a decline, opt-out, or closed call. Review all numbers and customer details before public use.

## 6. Learn every two weeks

Set a separate two-week reminder or hosted review task. It should count **sent**, **submitted**, **replied**, **booked**, and **published** separately; compare which topics and audiences produced real conversations; identify a failure or weak pitch; suggest one change; and ask the speaker:

> What did you work on in the last two weeks that the agent should understand? Which pitch felt most like you, and what should we improve next?

Update PROFILE.md and the agent's private instructions from the speaker's answer. Do not silently rewrite a metric, publish a new claim, or restart contact with someone who declined.

## Telegram

[TELEGRAM.md](TELEGRAM.md) gives the bot setup and a proposed first experience. Telegram is **not connected in this template**. The Google Sheet remains the approval surface until a separately built adapter can authenticate the owner and bind an approval to the exact message.
