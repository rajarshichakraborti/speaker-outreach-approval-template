const QUESTIONS = [
  ['name', 'What name should I use when I introduce you?'],
  ['work', 'What do you work on? A profile link or two sentences is enough.'],
  ['audience', 'Who would you like to speak or write for, and on what topic?'],
  ['proof', 'Tell me one thing you personally built or learned that you could discuss in public. A concrete example helps.'],
  ['region', 'Where can you attend in person? Are remote events okay?'],
  ['permission', 'May I use that example in a draft shown only to you? If model drafting is enabled, your answers and the public call page go to the model provider. Reply yes or no. This bot never sends it to an organizer.'],
];

export function emptyProfile() { return { answers: {}, paused: false, leads: [], drafts: [], tracker: [] }; }
const clean = value => String(value || '').trim().slice(0, 1200);
const nextQuestion = profile => QUESTIONS.findIndex(([key]) => !profile.answers[key]);
export function summary(profile) {
  const a = profile.answers;
  return `I know: ${a.name || 'your name is missing'}; ${a.work || 'your work is missing'}; audience: ${a.audience || 'missing'}; example: ${a.proof || 'missing'}; location: ${a.region || 'missing'}. Public draft permission: ${a.permission || 'missing'}.`;
}

export async function respond(profile, raw, services = {}) {
  const p = structuredClone(profile || emptyProfile());
  const input = clean(raw);
  const cmd = input.toLowerCase();
  if (cmd === '/forget') return { profile: emptyProfile(), messages: ['I removed your stored profile, leads, and drafts from this bot. Send /start to begin again.'], deleteProfile: true };
  if (cmd === '/pause') { p.paused = true; return { profile: p, messages: ['Paused. I will not prepare anything until you send /resume. This bot never sends external email.'] }; }
  if (cmd === '/resume') { p.paused = false; return { profile: p, messages: ['Resumed. Send /find to look for possible opportunities, or /help for commands.'] }; }
  if (cmd === '/help') return { profile: p, messages: ['Commands: /start onboarding or recap; /profile view your details; /find search public calls; /draft 1 draft for a numbered lead; /tracker view your outreach ledger; /mark 1 contacted (or replied, booked, skipped); /pause; /resume; /forget. This bot only prepares drafts. Gmail is not connected.'] };
  if (cmd === '/profile') return { profile: p, messages: [summary(p)] };
  if (cmd === '/tracker') return { profile: p, messages: [(p.tracker || []).length ? p.tracker.map((x, i) => `${i + 1}. ${x.title || 'Opportunity'} — ${x.status}\n${x.url}`).join('\n\n').slice(0, 3900) : 'Your private tracker is empty. Send /find to add possible opportunities.'] };
  if (cmd === '/start') {
    const n = nextQuestion(p);
    return { profile: p, messages: [n < 0 ? `Welcome back, ${p.answers.name}. ${summary(p)} Send /find when ready.` : `Hi. I can look for relevant opportunities and prepare a pitch for you to review. I never send outreach from this chat. ${n === 0 ? '' : `Here is what I already know: ${summary(p)} `}${QUESTIONS[n][1]}`] };
  }
  if (p.paused) return { profile: p, messages: ['I am paused. Send /resume to continue.'] };
  const n = nextQuestion(p);
  if (n >= 0 && !cmd.startsWith('/')) {
    const [key] = QUESTIONS[n];
    if (key === 'permission' && !['yes', 'no'].includes(cmd)) return { profile: p, messages: ['Please reply yes or no. This only controls whether I use your example in a private draft.'] };
    p.answers[key] = input;
    const after = nextQuestion(p);
    return { profile: p, messages: [after < 0 ? `Thanks, ${p.answers.name}. ${summary(p)} I can now search and show you a no-send example. Send /find. For ongoing outreach or email sending, the account owner would need to connect separate tools.` : QUESTIONS[after][1]] };
  }
  if (n >= 0) return { profile: p, messages: [QUESTIONS[n][1]] };
  if (cmd === '/find') {
    if (!services.search) return { profile: p, messages: ['Search is not configured yet. The bot operator needs to add a Firecrawl key. Your profile is saved.'] };
    const query = `${p.answers.audience} call for speakers OR write for us ${p.answers.region}`.slice(0, 300);
    const leads = await services.search(query);
    p.leads = leads.slice(0, 3).map(x => ({ title: clean(x.title), url: clean(x.url), description: clean(x.description) }));
    p.tracker ||= [];
    for (const lead of p.leads) if (!p.tracker.some(x => x.url === lead.url)) p.tracker.push({ title: lead.title, url: lead.url, status: 'found', updatedAt: new Date().toISOString() });
    const list = p.leads.map((x, i) => `${i + 1}. ${x.title || 'Opportunity'}\n${x.url}\n${x.description.slice(0, 170)}`).join('\n\n');
    return { profile: p, messages: [list ? `These are leads, not yet verified calls. Check the date and submission rules before using one.\n\n${list}\n\nSend /draft 1, /draft 2, or /draft 3 to prepare a private pitch.` : 'I found no useful leads. Try again later or bring me a call page when that feature is added.'] };
  }
  const draftMatch = cmd.match(/^\/draft\s+([1-3])$/);
  if (draftMatch) {
    const lead = p.leads[Number(draftMatch[1]) - 1];
    if (!lead) return { profile: p, messages: ['Search first with /find, then choose a listed number.'] };
    const page = services.read ? await services.read(lead.url) : { markdown: lead.description, url: lead.url, title: lead.title };
    const source = clean(page.markdown).slice(0, 1200);
    const fallback = `Possible pitch for ${lead.title || 'this outlet'}\n\nI work on ${p.answers.work}. I could share a practical session for ${p.answers.audience}.\n\nBefore sending, check the call date, audience, contact route, and whether this example can be discussed publicly.\n\nSource: ${lead.url}`;
    const draft = (p.answers.permission === 'yes' && services.compose
      ? await services.compose({ profile: p.answers, lead, source })
      : null) || fallback;
    p.drafts.push({ url: lead.url, text: clean(draft).slice(0, 3500), createdAt: new Date().toISOString() });
    const tracked = p.tracker.find(x => x.url === lead.url);
    if (tracked && tracked.status === 'found') { tracked.status = 'drafted'; tracked.updatedAt = new Date().toISOString(); }
    return { profile: p, messages: [`PRIVATE DRAFT — not sent\n\n${p.drafts.at(-1).text}\n\nSource: ${lead.url}\n\nPlease check claims, dates, recipient, and organizer rules yourself. This bot cannot email anyone.`] };
  }
  const mark = cmd.match(/^\/mark\s+(\d+)\s+(contacted|replied|booked|skipped)$/);
  if (mark) {
    const item = (p.tracker || [])[Number(mark[1]) - 1];
    if (!item) return { profile: p, messages: ['That tracker number was not found. Send /tracker to see the list.'] };
    item.status = mark[2]; item.updatedAt = new Date().toISOString();
    return { profile: p, messages: [`Recorded ${item.title || item.url} as ${item.status}. This is your manual note; I did not check Gmail or send a message.`] };
  }
  return { profile: p, messages: ['I can help you get started. Send /find for possible opportunities, /profile to see what I know, or /help for commands.'] };
}
