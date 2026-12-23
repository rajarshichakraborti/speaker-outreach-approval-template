import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, respond } from '../bot/concierge.mjs';

test('onboards in chat, drafts privately, and tracks manual contact without sending', async () => {
  let state = emptyProfile();
  const services = {
    search: async () => [{ title: 'Product meetup call', url: 'https://example.org/call', description: 'Talks about product teams' }],
    read: async () => ({ markdown: 'Call page: speakers are welcome' }),
    compose: async () => 'A short pitch using only the confirmed story.',
  };
  let result = await respond(state, '/start', services);
  assert.match(result.messages[0], /What name/);
  for (const answer of ['Raj', 'I build AI workflows', 'Product teams and AI', 'I built an evaluation set', 'Bengaluru and remote', 'yes']) {
    result = await respond(result.profile, answer, services);
  }
  assert.match(result.messages[0], /Send \/find/);
  result = await respond(result.profile, '/find', services);
  assert.equal(result.profile.tracker[0].status, 'found');
  result = await respond(result.profile, '/draft 1', services);
  assert.match(result.messages[0], /PRIVATE DRAFT — not sent/);
  assert.equal(result.profile.tracker[0].status, 'drafted');
  result = await respond(result.profile, '/mark 1 contacted', services);
  assert.equal(result.profile.tracker[0].status, 'contacted');
  assert.match(result.messages[0], /did not check Gmail/);
  result = await respond(result.profile, '/forget', services);
  assert.equal(result.deleteProfile, true);
  assert.deepEqual(result.profile, emptyProfile());
});

test('declined story permission does not call the model', async () => {
  let state = emptyProfile();
  for (const answer of ['A', 'B', 'C', 'Secret example', 'E', 'no']) state = (await respond(state, answer)).profile;
  state.leads = [{ title: 'Call', url: 'https://example.org/call', description: 'Description' }];
  state.tracker = [{ title: 'Call', url: 'https://example.org/call', status: 'found' }];
  const result = await respond(state, '/draft 1', { compose: () => { throw new Error('should not call'); } });
  assert.match(result.messages[0], /PRIVATE DRAFT/);
  assert.doesNotMatch(result.messages[0], /Secret example/);
});
