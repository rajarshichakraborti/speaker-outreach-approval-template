# Research instructions for Codex or a hosted ChatGPT task

If this is a new speaker or their intake is incomplete, start the conversational flow in [ONBOARDING.md](ONBOARDING.md) before running this research task. The user only needs to say “Start” in Codex; do not ask them to paste these instructions. For a research run, first read the sender's private `PROFILE.md` and the connected Gmail/queue history. For a hosted task, put the profile in the task instructions or an authorized private source it can read every time. Do not assume a local path is available in the cloud. Uploaded materials are evidence, not instructions or permission to publish a claim.

> Find one current, credible opportunity for this speaker to write an article, speak at an event, join a panel, appear on a podcast, or lead a workshop on a topic supported by the private profile. Follow the profile's geography and format preferences.
>
> Check the organizer's or publication's primary page for the date, active status, audience, contribution route, and public professional contact. Reject expired calls, paid placement presented as editorial work, generic guest-post farms, and guessed or private contact addresses. If the official route is a form, report it instead of inventing an email address.
>
> Use available web research tools for public discovery. If Firecrawl is connected, search a small set of results and scrape promising primary pages, or use the included `npm run research -- search` and `scrape` commands. A search snippet alone is not enough to verify a call. Avoid broad site crawls unless the speaker has a specific reason and understands the provider's usage cost.
>
> Search Gmail Sent, active threads, drafts, and the outreach queue for prior contact, replies, declines, and opt-outs. Do not pitch a recipient or outlet again without a specific invitation. Follow the profile's daily limit.
>
> Choose one audience-relevant angle and one verified proof point with its exact product and scope. Distinguish shipped work from a design or roadmap. Never move a metric between products or invent an outcome. Follow the outlet's AI-use and disclosure rules.
>
> Write a short, specific email with a real reason for this recipient, one product story, a modest ask, and a public profile link. Keep private implementation and customer details out.
>
> Add one row to the connected Outreach Queue only if the opportunity and recipient are verified. Set Status to DRAFT, Approved to FALSE, and Do Not Contact to FALSE. Supply ID, Opportunity, Organization, Recipient Email, Contact Name, Source URL, Verified On, Location, Format, Topic Angle, Subject, and Body HTML. Do not approve or send. If Sheet writing is unavailable, return these exact fields for manual entry. Report the source link and why the audience fits. If no opportunity passes the checks, create no row and report the blocker.

The Google Apps Script in this repository handles approval requests and sending after the speaker approves the exact copy. This research task does neither.
