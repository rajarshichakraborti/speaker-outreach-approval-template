import test from 'node:test';
import assert from 'node:assert/strict';
import { searchWeb, readPage } from '../src/firecrawl.mjs';

test('search requests public web pages with page content and returns sourced results', async () => {
  let request;
  const results = await searchWeb('AI product conference call for speakers', {
    limit: 2,
    apiKey: 'test-key',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ success: true, data: { web: [
        { url: 'https://event.example/cfp', title: 'Call for speakers', markdown: '# Call for speakers' },
      ] } }) };
    },
  });
  assert.equal(request.url, 'https://api.firecrawl.dev/v2/search');
  assert.equal(request.options.headers.Authorization, 'Bearer test-key');
  assert.deepEqual(JSON.parse(request.options.body).scrapeOptions, { formats: ['markdown'] });
  assert.deepEqual(results, [{ url: 'https://event.example/cfp', title: 'Call for speakers', description: '', markdown: '# Call for speakers' }]);
});

test('known page scrape returns its markdown and source URL', async () => {
  const page = await readPage('https://event.example/cfp', {
    fetchImpl: async () => ({ ok: true, json: async () => ({ success: true, data: {
      metadata: { sourceURL: 'https://event.example/cfp', title: 'CFP' }, markdown: 'Submission dates and organizer details',
    } }) }),
  });
  assert.equal(page.url, 'https://event.example/cfp');
  assert.match(page.markdown, /Submission dates/);
});

test('rejects non-web URLs and failed provider responses', async () => {
  await assert.rejects(() => readPage('file:///private/secret'), /Only public http/);
  await assert.rejects(() => searchWeb('speaking events', {
    fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({ error: 'rate limit' }) }),
  }), /rate limit/);
});
