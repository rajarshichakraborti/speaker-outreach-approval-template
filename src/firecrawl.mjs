const API_BASE = 'https://api.firecrawl.dev/v2';

function validUrl(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only public http(s) URLs can be scraped.');
  }
  return url.toString();
}

function headers(apiKey) {
  return {
    'Content-Type': 'application/json',
    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
  };
}

async function request(path, body, { apiKey, fetchImpl }) {
  const response = await fetchImpl(`${API_BASE}${path}`, {
    method: 'POST',
    headers: headers(apiKey),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(`Firecrawl ${path} failed (${response.status}): ${payload.error || payload.message || 'unknown error'}`);
  }
  return payload.data ?? payload;
}

/** Search public web pages. Results are leads until their primary pages are read and verified. */
export async function searchWeb(query, { limit = 5, apiKey = process.env.FIRECRAWL_API_KEY, fetchImpl = fetch } = {}) {
  if (typeof query !== 'string' || query.trim().length < 3 || query.length > 300) {
    throw new Error('Search query must be 3–300 characters.');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    throw new Error('Search limit must be an integer from 1 to 10.');
  }
  const data = await request('/search', {
    query: query.trim(),
    limit,
    sources: ['web'],
    scrapeOptions: { formats: ['markdown'] },
  }, { apiKey, fetchImpl });
  const web = Array.isArray(data.web) ? data.web : Array.isArray(data) ? data : [];
  return web.map((item) => ({
    url: item.url,
    title: item.title || '',
    description: item.description || '',
    markdown: typeof item.markdown === 'string' ? item.markdown.slice(0, 20000) : '',
  })).filter((item) => item.url).slice(0, limit);
}

/** Read one known public source page in full enough to verify its details. */
export async function readPage(url, { apiKey = process.env.FIRECRAWL_API_KEY, fetchImpl = fetch } = {}) {
  const pageUrl = validUrl(url);
  const data = await request('/scrape', {
    url: pageUrl,
    formats: ['markdown'],
  }, { apiKey, fetchImpl });
  return {
    url: data.metadata?.sourceURL || pageUrl,
    title: data.metadata?.title || '',
    markdown: typeof data.markdown === 'string' ? data.markdown.slice(0, 40000) : '',
  };
}
