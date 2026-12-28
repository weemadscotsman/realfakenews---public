/**
 * Offline test of the publishing pipeline. No API keys and no real AI calls.
 *
 *   npx tsx scripts/verify-newsroom.ts
 *
 * Uses Netlify's own BlobsServer for storage and a fake AI server that can be told to
 * misbehave. Every function call runs in its own Node process, like separate instances.
 * FUNCTIONS_DIR can point at zip-it-and-ship-it output to test the real bundles instead.
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { BlobsServer } from '@netlify/blobs/server';
import { getStore } from '@netlify/blobs';

const FUNCTIONS_DIR = path.resolve(process.env.FUNCTIONS_DIR || 'netlify/functions');
const SECRET = 'test-admin-secret';
const today = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------- child mode
if (process.argv[2] === '--call') {
  const { fn, url, method, body, headers } = JSON.parse(process.argv[3]);
  const file = pathToFileURL(
    process.env.FUNCTIONS_DIR
      ? path.join(FUNCTIONS_DIR, fn, 'netlify/functions', `${fn}.mjs`)
      : path.join(FUNCTIONS_DIR, `${fn}.ts`)
  ).href;
  let handler = (await import(file)).default;
  while (handler && typeof handler !== 'function') handler = handler.default;
  const out: any = {};
  try {
    const res = await handler(new Request(url, { method, headers, body }), {});
    if (res) {
      out.status = res.status;
      out.location = res.headers.get('location');
      out.text = await res.text();
    }
  } catch (err: any) {
    out.threw = String(err?.message || err);
  }
  await fs.writeFile(process.argv[4], JSON.stringify(out));
  process.exit(0);
}

// ---------------------------------------------------------------- fake AI
type Safety = 'ok' | 'http500' | 'garbage' | 'missing' | 'stringy' | 'flag-politics' | 'flag-extras' | 'flag-most' | 'flag-clip';
let safety: Safety = 'ok';
let writersBroken = false;
let writerDelayMs = 40;
let calls = { writer: 0, safety: 0 };
let reviewedText = '';

const ai = http.createServer(async (req, res) => {
  let raw = '';
  for await (const c of req) raw += c;
  if (req.url?.endsWith('/models')) return res.end('{"data":[]}');
  const body = JSON.parse(raw);
  const system: string = body.messages[0].content;
  const user: string = body.messages.at(-1).content;
  const reply = (v: unknown) =>
    res.end(
      JSON.stringify({
        model: body.model,
        choices: [{ message: { content: typeof v === 'string' ? v : JSON.stringify(v) } }],
      })
    );
  res.setHeader('content-type', 'application/json');

  if (system.includes('safety editor')) {
    calls.safety++;
    const items: { id: string; text: string }[] = JSON.parse(user).items;
    reviewedText += items.map((i) => i.text).join('\n');
    if (safety === 'http500') { res.statusCode = 500; return res.end('{}'); }
    if (safety === 'garbage') return reply('Looks fine to me!');
    if (safety === 'missing') return reply({ results: items.slice(1).map((i) => ({ id: i.id, safe: true })) });
    if (safety === 'stringy') return reply({ results: items.map((i) => ({ id: i.id, safe: 'true' })) });
    const bad = (id: string) =>
      (safety === 'flag-politics' && id === 'politics') ||
      (safety === 'flag-extras' && /^(edition-theme|comments-|ad-|thread-|joke|.*-debate-|gitgoss-)/.test(id)) ||
      (safety === 'flag-most' && !['breaking', 'tech'].includes(id)) ||
      (safety === 'flag-clip' && id === 'live-clip');
    return reply({ results: items.map((i) => ({ id: i.id, safe: !bad(i.id), reason: 'test' })) });
  }
  if (system.includes('GIT-GOSS technology satire desk')) {
    return reply({
      roasts: [
        {
          id: 'eddie-repo-weemadscotsman-demo-repo',
          headline: 'GITGOSS-MARK demo headline',
          roast: 'GITGOSS-MARK roast line that stays strictly satirical.',
          anchor: 'Unit 404',
          anchorAvatar: '🖨️',
          castReactions: [
            { character: 'Zara Nightshade', avatar: '🔮', line: 'GITGOSS-MARK reaction one.' },
            { character: 'Sheila (Roomba)', avatar: '🤖', line: 'GITGOSS-MARK reaction two.' },
          ],
        },
        {
          id: 'eddie-repo-weemadscotsman-bad-repo',
          headline: 'GITGOSS-MARK bad headline',
          roast: 'GITGOSS-MARK bad roast.',
          anchor: 'Chad Thunderwrite',
          anchorAvatar: '💼',
          castReactions: [],
        },
      ],
    });
  }
  if (system.includes('20-second satirical TV news broadcast clip')) {
    calls.writer++;
    return reply({
      category: 'Breaking',
      headline: 'CLIP-MARK Kettle Refuses Overtime',
      beats: [
        { banner: 'BREAKING NOW', caption: 'CLIP-MARK beat 1', spoken: 'Breaking kettle news.' },
        { banner: 'LIVE DETAIL', caption: 'CLIP-MARK beat 2', spoken: 'Unions demand biscuits.' },
        { banner: 'STUDIO INTERRUPT', caption: 'CLIP-MARK beat 3', spoken: 'Sheila disagrees loudly.' },
        { banner: 'SPONSORED BREAK', caption: 'CLIP-MARK ad beat 4', spoken: 'Sponsored by PURP TV.' },
      ],
      castInterrupt: { character: 'Sheila (Roomba)', avatar: '🤖', line: 'CLIP-MARK interrupt!' },
      tickerLine: 'CLIP-MARK TICKER LINE',
      promoPitch: 'CLIP-MARK clearly labelled ad pitch.',
    });
  }
  if (system.includes('satirical news for Real Fake News')) {
    calls.writer++;
    if (writersBroken) return reply('not json');
    await new Promise((r) => setTimeout(r, writerDelayMs));
    const n = calls.writer;
    return reply({
      headline: `Kettle ${n} Declares War`,
      subheadline: 'SUBHEAD-MARK',
      excerpt: 'An excerpt',
      content: '<p onclick="x()">Body</p><script>alert(1)</script><img src=x onerror=y><p>DEEP-BODY-MARK</p>',
      callbacks: [],
    });
  }
  if (system.includes('sitcom newsroom gossip'))
    return reply({
      storyComments: Object.fromEntries(
        ['breaking', 'politics', 'tech'].map((s) => [s, [{ character: 'Nonna', avatar: 'N', role: 'Judge', stance: 'pro', quote: 'CRITIC-MARK' }]])
      ),
      castDebates: [{ topic: 'CRITIC-MARK', participants: [{ character: 'Clive', avatar: 'C', line: 'CRITIC-MARK' }], verdict: 'v' }],
      sponsoredPitches: [],
    });
  return reply({
    headlineTheme: 'EDITOR-MARK theme',
    editionSummary: 'EDITOR-MARK summary',
    threadUpdates: [{ title: 'EDITOR-MARK thread', summary: 'EDITOR-MARK', characters: ['Unit 404'], status: 'active' }],
    newRecurringJoke: 'EDITOR-MARK recurring joke',
  });
});
const listen = (s: http.Server) =>
  new Promise<number>((r) => s.listen(0, '127.0.0.1', () => r((s.address() as any).port)));

// ---------------------------------------------------------------- harness
/**
 * BlobsServer checks the version and writes in two separate steps, so parallel conditional
 * writes can both succeed. The hosted service documents them as conditional, so queue them here.
 */
class AtomicBlobsServer extends BlobsServer {
  constructor(options: ConstructorParameters<typeof BlobsServer>[0]) {
    super(options);
    const self = this as any;
    const put = self.put.bind(this);
    let queue: Promise<unknown> = Promise.resolve();
    self.put = (req: Request) => (queue = queue.then(() => put(req)));
  }
}

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'rfn-test-'));
const aiPort = await listen(ai);
let blobs: BlobsServer;
let blobContext: any;
let dispatched: any[] = [];

const site = http.createServer(async (req, res) => {
  let raw = '';
  for await (const c of req) raw += c;
  if (req.url === '/.netlify/functions/newsroom-worker-background') dispatched.push(JSON.parse(raw));
  res.statusCode = 202;
  res.end();
});
const sitePort = await listen(site);
const ORIGIN = `http://127.0.0.1:${sitePort}`;

async function freshStorage() {
  if (blobs) await blobs.stop();
  blobs = new AtomicBlobsServer({ directory: await fs.mkdtemp(path.join(tmp, 'blobs-')), token: 't', logger: () => {} });
  const { port } = await blobs.start();
  const edgeURL = `http://127.0.0.1:${port}`;
  blobContext = { edgeURL, uncachedEdgeURL: edgeURL, token: 't', siteID: 'site', deployID: 'dep', primaryRegion: 'us-east-2' };
  dispatched = [];
  calls = { writer: 0, safety: 0 };
  safety = 'ok';
  writersBroken = false;
  writerDelayMs = 40;
  reviewedText = '';
}
const store = () => getStore({ name: 'rfnn-newsroom', consistency: 'strong', ...blobContext });
const read = (key: string) => store().get(key, { type: 'json' }) as Promise<any>;

let n = 0;
async function call(fn: string, opt: { qs?: string; method?: string; body?: unknown; headers?: any; env?: any } = {}) {
  const out = path.join(tmp, `out-${n++}.json`);
  const arg = JSON.stringify({
    fn,
    url: `${ORIGIN}/.netlify/functions/${fn}${opt.qs || ''}`,
    method: opt.method || (opt.body ? 'POST' : 'GET'),
    body: opt.body ? JSON.stringify(opt.body) : undefined,
    headers: opt.headers || {},
  });
  const child = spawn(process.execPath, [...process.execArgv, process.argv[1], '--call', arg, out], {
    stdio: process.env.VERBOSE ? 'inherit' : 'ignore',
    env: {
      PATH: process.env.PATH,
      FUNCTIONS_DIR: process.env.FUNCTIONS_DIR || '',
      AWS_LAMBDA_FUNCTION_NAME: 'pretend-we-are-deployed',
      NETLIFY_BLOBS_CONTEXT: Buffer.from(JSON.stringify(blobContext)).toString('base64'),
      URL: ORIGIN,
      NVIDIA_NIM_BASE_URL: `http://127.0.0.1:${aiPort}/v1`,
      NVIDIA_NIM_API_KEY: 'fake-key-for-tests',
      NEWSROOM_ADMIN_SECRET: SECRET,
      NEWSROOM_MIN_GAP_MS: '0',
      NEWSROOM_DISABLE_GITHUB: '1',
      CLIP_COOLDOWN_MS: '0',
      ...opt.env,
    },
  });
  await new Promise((r) => child.on('exit', r));
  const res = JSON.parse(await fs.readFile(out, 'utf8'));
  return { ...res, json: res.text?.startsWith('{') ? JSON.parse(res.text) : undefined };
}
const work = (env?: any) => call('newsroom-worker-background', { body: dispatched.at(-1), env });
const auth = { 'x-newsroom-secret': SECRET };
const id = `morning-${today}`;

let passed = 0;
async function test(name: string, fn: () => Promise<void>) {
  await freshStorage();
  await fn();
  passed++;
  console.log(`PASS  ${name}`);
}

// ---------------------------------------------------------------- tests
await test('a normal edition is published and readable from other processes', async () => {
  await call('newsroom-morning');
  assert.equal(dispatched.length, 1);
  assert.equal((await work()).threw, undefined);
  const latest = (await call('get-latest-edition', { qs: '?includeCanon=1&includePromoStats=1' })).json;
  assert.equal(latest.edition.id, id);
  assert.equal(latest.edition.stories.length, 9);
  assert.equal(latest.canonMemory.recentEditions[0].editionId, id);
  assert.equal(Object.values<any>(latest.promoStats.items).reduce((a, p) => a + p.impressions, 0), 3);
  const { slug, content } = latest.edition.stories[4];
  assert.ok(!/script|onclick|<img/.test(content) && content.includes('<p>'), content);
  assert.equal((await call('get-latest-edition', { qs: `?slug=${slug}` })).json.story.slug, slug);
  const job = (await call('newsroom-cycle', { qs: `?job=${id}`, headers: auth })).json.job;
  assert.equal(job.status, 'published');
  assert.equal(job.receipt.stories, 9);
  assert.equal(job.token, undefined);
  for (const mark of ['SUBHEAD-MARK', 'DEEP-BODY-MARK', 'CRITIC-MARK', 'EDITOR-MARK'])
    assert.ok(reviewedText.includes(mark), `${mark} never reached the safety review`);
});

await test('schedule firing twice and late retries make no second edition', async () => {
  await call('newsroom-morning');
  const first = dispatched[0];
  await work();
  const before = JSON.stringify(await read(`edition:${id}`));
  const writes = calls.writer;
  await call('newsroom-morning');
  assert.equal(dispatched.length, 1, 'published slot must not be dispatched again');
  await call('newsroom-worker-background', { body: first });
  assert.equal(calls.writer, writes);
  assert.equal(JSON.stringify(await read(`edition:${id}`)), before);
  assert.equal((await read('edition-index')).length, 1);
});

await test('five workers starting at once: one runs', async () => {
  await call('newsroom-morning');
  await Promise.all(Array.from({ length: 5 }, () => work()));
  assert.equal(calls.writer, 9);
  assert.equal((await read('edition-index')).length, 1);
  assert.equal((await read('canon-memory')).recentEditions.length, 1);
});

await test('two runs that both finish writing: first commit wins, state counted once', async () => {
  await call('newsroom-morning');
  writerDelayMs = 1500;
  const slow = work();
  while (calls.writer < 2) await new Promise((r) => setTimeout(r, 20));
  const job = await read(`job:${id}`);
  await store().setJSON(`job:${id}`, { ...job, leaseUntil: new Date(0).toISOString() });
  await Promise.all([slow, work()]);
  assert.equal(calls.writer, 18, 'both runs should have generated');
  const edition = await read(`edition:${id}`);
  assert.equal((await read('latest-edition')).runId, edition.runId);
  assert.equal((await read('edition-index')).length, 1);
  assert.equal((await read('canon-memory')).recentEditions.length, 1);
  const stats = await read('promo-stats');
  assert.equal(Object.values<any>(stats.items).reduce((a, p) => a + p.impressions, 0), 3);
});

await test('crash after commit: the retry finishes the same edition without writing a new one', async () => {
  await call('newsroom-morning');
  await work();
  const edition = await read(`edition:${id}`);
  for (const k of ['latest-edition', 'edition-index', 'canon-memory', 'promo-stats', `article:${edition.stories[0].slug}`])
    await store().delete(k);
  const job = await read(`job:${id}`);
  await store().setJSON(`job:${id}`, { ...job, status: 'failed' });
  const writes = calls.writer;
  await work();
  assert.equal(calls.writer, writes);
  assert.equal((await read('latest-edition')).runId, edition.runId);
  assert.equal((await read('canon-memory')).recentEditions.length, 1);
  assert.ok(await read(`article:${edition.stories[0].slug}`));
});

for (const mode of ['http500', 'garbage', 'missing', 'stringy'] as Safety[])
  await test(`safety review broken (${mode}): nothing published, then recovers on retry`, async () => {
    safety = mode;
    await call('newsroom-morning');
    assert.ok((await work()).threw, 'worker must fail so Netlify retries it');
    assert.equal(await read(`edition:${id}`), null);
    assert.equal(await read('latest-edition'), null);
    assert.equal(await read('canon-memory'), null);
    assert.equal((await read(`job:${id}`)).status, 'held');
    safety = 'ok';
    assert.equal((await work()).threw, undefined);
    assert.equal((await read('latest-edition')).id, id);
  });

await test('safety switched off, no key, or no safety key: nothing published', async () => {
  for (const env of [{ NVIDIA_NIM_ENABLE_SAFETY_GUARD: 'false' }, { NVIDIA_NIM_API_KEY: '' }]) {
    await call('newsroom-morning');
    assert.ok((await work(env)).threw);
    assert.equal(await read('latest-edition'), null);
  }
});

await test('a flagged story is left out; a mostly flagged edition is held', async () => {
  safety = 'flag-politics';
  await call('newsroom-morning');
  await work();
  const sections = (await read('latest-edition')).stories.map((s: any) => s.section);
  assert.ok(sections.length === 8 && !sections.includes('politics'));
  safety = 'flag-most';
  await call('newsroom-evening');
  assert.ok((await work()).threw);
  assert.equal((await read('latest-edition')).id, id, 'last good edition must stay up');
});

await test('flagged debates, comments, theme and canon never reach the site', async () => {
  safety = 'flag-extras';
  await call('newsroom-morning');
  await work();
  for (const key of ['latest-edition', 'canon-memory'])
    assert.ok(!/CRITIC-MARK|EDITOR-MARK/.test(JSON.stringify(await read(key))), key);
});

await test('all writers broken: no filler edition', async () => {
  writersBroken = true;
  await call('newsroom-morning');
  assert.ok((await work()).threw);
  assert.equal(await read('latest-edition'), null);
});

await test('evening builds on morning and takes over the front page', async () => {
  await call('newsroom-morning');
  await work();
  await call('newsroom-evening');
  await work();
  const canon = await read('canon-memory');
  assert.equal(canon.recentEditions.length, 2);
  assert.equal(canon.activeThreads.find((t: any) => t.title === 'EDITOR-MARK thread').escalationCount, 2);
  assert.equal((await read('latest-edition')).editionType, 'evening');
  assert.equal((await call('get-latest-edition', { qs: '?list=1' })).json.editions.length, 2);
});

await test('12 clicks at once from separate processes are all counted; bad ids get 404', async () => {
  const hits = await Promise.all(Array.from({ length: 12 }, () => call('promo-click', { qs: '?id=purp-tv-web' })));
  assert.ok(hits.every((h) => h.status === 302 && h.location.startsWith('https://')));
  assert.equal((await read('promo-stats')).items['purp-tv-web'].clicks, 12);
  assert.equal((await call('promo-click', { qs: '?id=evil' })).status, 404);
});

await test('Book of Eddie four advert links redirect cleanly and count clicks per advert', async () => {
  const expected: Record<string, string> = {
    'book-of-eddie-vol1-kindle': 'https://www.amazon.co.uk/dp/B0HY4981KW',
    'book-of-eddie-vol1-paperback': 'https://www.amazon.co.uk/dp/B0HY46K3B1',
    'book-of-eddie-vol2-kindle': 'https://www.amazon.co.uk/dp/B0HY4G768S',
    'book-of-eddie-vol2-paperback': 'https://www.amazon.co.uk/dp/B0HY4C996X',
  };
  for (const [id, url] of Object.entries(expected)) {
    const res = await call('promo-click', { qs: `?id=${id}&edition=test&slot=verify` });
    assert.equal(res.status, 302, `${id} should return 302`);
    assert.equal(res.location, url, `${id} should redirect to exact clean Amazon URL`);
    assert.ok(!res.location.includes('?') && !res.location.includes('utm_'), `${id} must have no tracking params`);
  }
  const res2 = await call('promo-click', { qs: '?id=book-of-eddie-vol1-kindle&edition=test&slot=verify-2' });
  assert.equal(res2.status, 302);
  const stats = await read('promo-stats');
  assert.equal(stats.items['book-of-eddie-vol1-kindle'].clicks, 2);
  assert.equal(stats.items['book-of-eddie-vol1-paperback'].clicks, 1);
  assert.equal(stats.items['book-of-eddie-vol2-kindle'].clicks, 1);
  assert.equal(stats.items['book-of-eddie-vol2-paperback'].clicks, 1);
});

await test('strangers cannot start runs, forge jobs or use the probe', async () => {
  const body = { edition: 'special' };
  assert.equal((await call('newsroom-cycle', { body })).status, 401);
  assert.equal((await call('newsroom-cycle', { body, env: { NEWSROOM_ADMIN_SECRET: '' } })).status, 401);
  assert.equal((await call('newsroom-scheduled', { qs: '?manual=true' })).status, 410);
  assert.equal((await call('check-api-status', { qs: '?probe=1' })).status, 401);
  await call('newsroom-morning');
  await call('newsroom-worker-background', { body: { jobId: id, token: 'guess' } });
  assert.equal(calls.writer, 0);
  assert.equal((await call('newsroom-cycle', { body, headers: auth })).status, 202);
});

await test('storage missing on a deployed site is an error, not a silent local write', async () => {
  const env = { NETLIFY_BLOBS_CONTEXT: '' };
  assert.ok((await call('newsroom-morning', { env })).threw);
  assert.equal((await call('get-latest-edition', { env })).status, 500);
  assert.equal((await call('check-api-status', { env })).json.storage.backend, 'unavailable');
});

await test('GIT-GOSS facts keep verified metadata intact and drop safety-flagged roasts', async () => {
  const mockFacts = JSON.stringify([
    {
      id: 'eddie-repo-weemadscotsman-demo-repo',
      bucket: 'eddie-repo',
      verifiedFact: {
        repoFullName: 'weemadscotsman/demo-repo',
        htmlUrl: 'https://github.com/weemadscotsman/demo-repo',
        description: 'Demo public repository',
        language: 'TypeScript',
        stars: 42,
        license: 'MIT',
        pushedAt: `${today}T10:00:00Z`,
        latestReleaseTag: 'v1.2.3',
        latestReleaseName: 'Demo Release',
        latestReleaseUrl: 'https://github.com/weemadscotsman/demo-repo/releases/tag/v1.2.3',
        isVerifiedRelease: true,
        activitySummary: `Verified Release v1.2.3 (Demo Release) · pushed ${today}`,
      },
    },
  ]);
  const env = { NEWSROOM_DISABLE_GITHUB: '0', NEWSROOM_MOCK_GIT_GOSS_JSON: mockFacts };
  await call('newsroom-morning');
  await work(env);
  const ed = await read('latest-edition');
  assert.equal(ed.gitGoss.length, 1);
  assert.equal(ed.gitGoss[0].verifiedFact.htmlUrl, 'https://github.com/weemadscotsman/demo-repo');
  assert.equal(ed.gitGoss[0].verifiedFact.isVerifiedRelease, true);
  assert.ok(reviewedText.includes('GITGOSS-MARK'), 'GIT-GOSS satire never reached safety review');

  // Now flag all extras (including gitgoss-*) and verify nothing leaks
  safety = 'flag-extras';
  await call('newsroom-evening');
  await work(env);
  const ev = await read('latest-edition');
  assert.equal(ev.gitGoss.length, 0);
  assert.ok(!/GITGOSS-MARK/.test(JSON.stringify(ev)));
});

await test('generate-clip returns 20s 4-beat live-nim clip and caches into Blobs pool', async () => {
  const res = await call('generate-clip', {
    method: 'POST',
    body: { topic: 'kettle strike' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.clip.durationSec, 20);
  assert.equal(res.json.clip.beats.length, 4);
  assert.equal(res.json.clip.source, 'live-nim');
  assert.equal(res.json.clip.safetyChecked, true);
  assert.ok(reviewedText.includes('CLIP-MARK'), 'live clip never reached safety review');
  const pool = await read('live-clip-pool');
  assert.equal(pool.clips.length, 1);
  assert.equal(pool.clips[0].id, res.json.clip.id);
});

await test('generate-clip locks strict mode to admin and fails closed on safety errors', async () => {
  const unauthStrict = await call('generate-clip', { qs: '?strict=1', method: 'POST', body: { topic: 'test' } });
  assert.equal(unauthStrict.status, 401);

  safety = 'http500';
  const strictFail = await call('generate-clip', { qs: '?strict=1', method: 'POST', headers: auth, body: { topic: 'test' } });
  assert.equal(strictFail.status, 503);

  safety = 'flag-clip';
  const strictFlagged = await call('generate-clip', { qs: '?strict=1', method: 'POST', headers: auth, body: { topic: 'test' } });
  assert.equal(strictFlagged.status, 503);

  const safeFallback = await call('generate-clip', { method: 'POST', body: { topic: 'test' } });
  assert.equal(safeFallback.status, 200);
  assert.equal(safeFallback.json.clip.source, 'edition-fallback');
  assert.equal(safeFallback.json.clip.safetyChecked, true);
  assert.ok(!/CLIP-MARK/.test(JSON.stringify(safeFallback.json.clip)));
});

await test('generate-clip cooldown serves cached-nim from Blobs pool without extra writer calls', async () => {
  const first = await call('generate-clip', { method: 'POST', body: {} });
  assert.equal(first.status, 200);
  assert.equal(first.json.clip.source, 'live-nim');
  const writesAfterFirst = calls.writer;

  const second = await call('generate-clip', {
    method: 'POST',
    body: {},
    env: { CLIP_COOLDOWN_MS: '60000' },
  });
  assert.equal(second.status, 200);
  assert.equal(second.json.clip.source, 'cached-nim');
  assert.equal(second.json.clip.id, first.json.clip.id);
  assert.equal(calls.writer, writesAfterFirst);
});

await test('broadcast-api /now, /playlist, /health, and /audio-feed return structured playout', async () => {
  await call('newsroom-morning');
  await work();

  const health = await call('broadcast-api', { qs: '/health' });
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'operational');
  assert.equal(health.json.fictionLabel, 'SATIRICAL FICTION — AI GENERATED');

  const now = await call('broadcast-api', { qs: '/now' });
  assert.equal(now.status, 200);
  assert.equal(now.json.label, 'SATIRICAL FICTION — AI GENERATED');
  assert.ok(now.json.nowPlaying && now.json.nextUp);

  const playlist = await call('broadcast-api', { qs: '/playlist' });
  assert.equal(playlist.status, 200);
  assert.ok(playlist.json.purpTvFeed && Array.isArray(playlist.json.purpTvFeed.items));
  assert.ok(playlist.json.items.length >= 2);

  const audioJson = await call('broadcast-api', { qs: '/audio-feed' });
  assert.equal(audioJson.status, 200);
  assert.equal(audioJson.json.channel, 'RFN RADIO');
});

await test('broadcast-api /audio-feed?format=rss returns valid RSS 2.0 XML with enclosure', async () => {
  const rss = await call('broadcast-api', { qs: '/audio-feed?format=rss' });
  assert.equal(rss.status, 200);
  assert.ok(rss.text.includes('<rss version="2.0"'));
  assert.ok(rss.text.includes('<enclosure'));
  assert.ok(rss.text.includes('RFN Radio'));
});

await test('broadcast-api respects RFN_BROADCAST_KILL_SWITCH and tracks playout metrics', async () => {
  const killEnv = { RFN_BROADCAST_KILL_SWITCH: '1' };
  const health = await call('broadcast-api', { qs: '/health', env: killEnv });
  assert.equal(health.status, 200);
  assert.equal(health.json.killSwitchActive, true);
  assert.equal(health.json.status, 'standby-kill-switch');

  const blocked = await call('generate-clip', { method: 'POST', body: {}, env: killEnv });
  assert.equal(blocked.status, 503);

  const inc = await call('broadcast-api', {
    qs: '/metrics',
    method: 'POST',
    body: { event: 'playStart' },
  });
  assert.equal(inc.status, 200);
  assert.equal(inc.json.metrics.playStarts, 1);

  const got = await call('broadcast-api', { qs: '/metrics' });
  assert.equal(got.status, 200);
  assert.equal(got.json.metrics.playStarts, 1);
});

await test('subscribe-newsletter persists subscribers durably in Blobs and deduplicates', async () => {
  const first = await call('subscribe-newsletter', {
    method: 'POST',
    body: { email: 'eddie@example.com' },
  });
  assert.equal(first.status, 200);
  assert.equal(first.json.success, true);
  assert.equal(first.json.alreadySubscribed, false);
  assert.ok(first.json.message.includes('outbound mailer'));

  const dup = await call('subscribe-newsletter', {
    method: 'POST',
    body: { email: 'EDDIE@example.com' },
  });
  assert.equal(dup.status, 200);
  assert.equal(dup.json.alreadySubscribed, true);

  const stored = await read('newsletter-subscribers');
  assert.ok(stored.subscribers['eddie@example.com']);
  assert.equal(Object.keys(stored.subscribers).length, 1);
});

await test('canon records recentCharacterQuotes and avoids duplicate appliance comment templates', async () => {
  await call('newsroom-morning');
  await work();

  const canon = await read('canon-memory');
  assert.ok(canon.recentCharacterQuotes && Object.keys(canon.recentCharacterQuotes).length > 0);

  const edition = await read('latest-edition');
  const allApplianceLines = edition.stories.flatMap((s: any) =>
    (s.applianceComments || []).map((a: any) => `${a.appliance}: ${a.comment.replace(/".*?"/g, '"X"')}`)
  );
  const uniqueLines = new Set(allApplianceLines);
  assert.equal(uniqueLines.size, allApplianceLines.length, 'duplicate appliance template found in same edition');
});

await test('admin takedown removes targeted stories everywhere and strips third-party images', async () => {
  await call('newsroom-morning');
  await work();

  const ed = await read('latest-edition');
  const victim = ed.stories.find((s: any) => s.section === 'tech');
  assert.ok(victim);
  // Inject a simulated BBC image URL on another story to verify stripping
  const mutated = {
    ...ed,
    stories: ed.stories.map((s: any) =>
      s.section === 'politics' ? { ...s, image: 'https://ichef.bbci.co.uk/news/demo.jpg' } : s
    ),
  };
  await store().setJSON('latest-edition', mutated);
  await store().setJSON(`edition:${ed.id}`, mutated);

  const unauth = await call('newsroom-cycle', {
    method: 'POST',
    body: { action: 'takedown', slugs: [victim.slug], stripThirdPartyImages: true },
  });
  assert.equal(unauth.status, 401);

  const ok = await call('newsroom-cycle', {
    method: 'POST',
    headers: auth,
    body: { action: 'takedown', slugs: [victim.slug], stripThirdPartyImages: true },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.json.removedSlugs.includes(victim.slug));
  assert.ok(ok.json.strippedImagesCount >= 1);

  const articleCheck = await call('get-latest-edition', { qs: `?slug=${victim.slug}` });
  assert.equal(articleCheck.status, 404);

  const updated = await read('latest-edition');
  assert.ok(!updated.stories.some((s: any) => s.slug === victim.slug));
  assert.ok(!updated.stories.some((s: any) => String(s.image || '').includes('bbci.co.uk')));
  assert.ok(updated.stories.every((s: any) => String(s.image || '').startsWith('/images/desks/')));
});

await test('broadcast-api purpTvFeed has zero duplicate streamUrl entries', async () => {
  await call('newsroom-morning');
  await work();
  const pl = await call('broadcast-api', { qs: '/playlist' });
  assert.equal(pl.status, 200);
  const urls: string[] = pl.json.purpTvFeed.items.map((i: any) => i.streamUrl);
  assert.equal(new Set(urls).size, urls.length, `duplicate streamUrl found: ${urls.join(', ')}`);
  assert.equal(urls.length, 2);
});

console.log(`\n${passed} tests passed.`);
await blobs!.stop();
ai.close();
site.close();
await fs.rm(tmp, { recursive: true, force: true });
process.exit(0);
