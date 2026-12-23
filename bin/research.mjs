#!/usr/bin/env node
import { searchWeb, readPage } from '../src/firecrawl.mjs';

const [command, value, ...options] = process.argv.slice(2);
try {
  if (command === 'search' && value) {
    const limitIndex = options.indexOf('--limit');
    const limit = limitIndex >= 0 ? Number(options[limitIndex + 1]) : 5;
    console.log(JSON.stringify({ kind: 'search', query: value, checkedAt: new Date().toISOString(), results: await searchWeb(value, { limit }) }, null, 2));
  } else if (command === 'scrape' && value) {
    console.log(JSON.stringify({ kind: 'source', checkedAt: new Date().toISOString(), result: await readPage(value) }, null, 2));
  } else {
    console.error('Usage: npm run research -- search "query" [--limit 5] | scrape "https://public-page"');
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
