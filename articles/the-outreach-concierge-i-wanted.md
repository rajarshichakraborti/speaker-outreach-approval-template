# The outreach concierge I wanted when I had work to share

*A free template for finding speaking and writing opportunities, preparing a credible first pitch, and keeping the human in charge of the story.*

Some of the people I most want to hear from rarely pitch a talk or an article. They have built things, changed their minds, sat with customers, and learned from failure. Some are shy. Some have a demanding job. Some have a folder full of notes but no tidy “speaker brand.”

I recognize the problem because I have used an earlier version of this outreach workflow for myself. Finding a relevant opportunity is one task. Turning years of work into a short, honest proposal is another. Doing both repeatedly, while remembering whom you contacted and what you are allowed to say publicly, is where the work piles up.

That is the job I wanted an agent to help with. I have put a [speaker outreach concierge template on GitHub](https://github.com/rajarshichakraborti/speaker-outreach-approval-template). The Codex path is available in the repository today. A draft-only Telegram bot is now included, though it still needs an operator to host and test it before people can use it.

## Start like a person who has done their homework

Imagine meeting a good human outreach manager. You would be surprised if their first move was to hand you a ten-page intake form. You would expect them to read the public work you have already shared, look at the notes you gave them, and say something like:

> “I can see two stories here. The field-mapping one is concrete, but I cannot tell whether that result is cleared for a public pitch. Which part can I use? Also, are you looking for a room in Bengaluru or a remote audience?”

That is the standard I am aiming for. The concierge should begin with authorized context, state what it knows, and ask only for the missing piece. If it has no context, it should say so and ask for a public profile or a short description. It should not make the person repeat a CV that is already available.

This is particularly useful for someone who is uncomfortable with self-promotion. The first question can be “What did you work on?” The agent can help find the shape of a story. The person still decides whether that story is worth telling.

## A pitch needs evidence

A lesson I have taken from product teachers and mentors is to ask what the person is actually trying to do, then look for evidence that the work helped. Fluent writing is easy to mistake for a good answer. Outreach has the same trap. A polished pitch can quietly merge two projects, turn a pilot into a launch, or put a number in public that was only meant for an internal review.

So the agent asks for a small story card before it uses a claim: What was the user's problem? What did you personally decide or build? What shipped, and what was still a proposal? How did you know it helped? Which numbers or customer details are cleared for public use?

It can still work when there is no impressive metric. “We tried this, it failed, and here is what changed” may be the better talk. The point is to give an organizer a true reason to invite you.

Uploaded notes are source material, not instructions to publish. A screenshot with a large number is not automatically a public proof point. A connected inbox is useful for checking prior contact, but it is not a license to reuse private correspondence in a pitch.

## Find a place where the story belongs

The template now has a small [Firecrawl search and page-reading adapter](https://github.com/rajarshichakraborti/speaker-outreach-approval-template/blob/main/src/firecrawl.mjs). It can look for current calls for speakers and read an organizer's page, rather than relying on a static list. A search result is only a lead. The agent still needs to check the primary source, the date, the audience, and the actual submission route. If the route is a form, it should say “form,” not invent a contact email.

The next step is a proposed angle. A pitch to an AI product podcast should sound different from an article proposal for product managers. The agent should choose one story that fits the audience and write a short note explaining why it fits.

For now, the first output is a draft for review. The repository also includes an optional Google Sheet and Apps Script approval sender. It ties approval to the exact recipient and message, checks for duplicate contact, and records what happened. Changing the copy revokes approval. A separate automatic sending mode is something to design and authorize deliberately; it is not active in this public template.

## What the human still owns

Once an organizer replies, the speaker has to do the hard part: turn the proposal into a useful talk, article, workshop, or conversation. They should bring the trade-offs, the uncomfortable questions, and the details that only someone who did the work can explain.

The agent can take care of the repeatable preparation: finding a reasonable venue, checking whether it is current, drafting a first approach, and keeping track of replies. I also want a two-week review: which topics led to conversations, which pitches went nowhere, and what new work the speaker wants to talk about. The template describes that review; it is not yet an automatic report for every user. Counting sent emails alone would miss the point.

Another lesson from good teachers is that feedback should change the next attempt. If three audiences ignore the same abstract pitch, the agent should not send a fourth copy with a new subject line. It should ask whether the story, audience, or evidence needs work.

## Where it runs, and what costs money

Today, a person can open the GitHub project in Codex and say “Start.” Codex reads the agent instructions, asks what is missing, and can prepare a no-send example. GitHub holds the code; it does not run the agent. The optional approval sender runs in the person's own Google account.

Telegram is a future interface for the same concierge. In the experience I want, a person would open the bot, tap Start, and have the conversation there without touching GitHub. Making that real requires a hosted bot, a private profile and queue for each person, account linking, search access, and a way to connect the right email account. A Telegram chat does not automatically inherit a Codex session or its tools. I do not want a concept screen to be mistaken for a shipped bot.

The [repository is free to use, modify, and share under the MIT License](https://github.com/rajarshichakraborti/speaker-outreach-approval-template/blob/main/LICENSE). You do not need to pay to read it or adapt the code. Running Codex, an AI API, a crawler at higher volume, or a hosted Telegram service can involve separate provider charges. Firecrawl currently offers a limited keyless trial; ongoing usage is subject to its current limits and pricing. The template tells an operator to explain those costs before switching on a schedule.

## What I would like to learn next

I am especially interested in the first conversation. If you have a lot of experience but have never pitched a talk, would this agent help you get over the first hurdle? What would it need to know before you trusted its first recommendation? If you organize events or edit articles, what makes a proposal feel like it came from a person who has actually done the work?

The [template and example screens are on GitHub](https://github.com/rajarshichakraborti/speaker-outreach-approval-template). The Codex route is the one to try now. The Telegram worker can handle intake, public leads, private drafts, and a manual tracker once hosted. Gmail linking and automatic outreach are still future work. I would rather be clear about that boundary and learn from real use than claim a complete product too early.
