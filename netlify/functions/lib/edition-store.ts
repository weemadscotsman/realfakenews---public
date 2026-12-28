/**
 * Persistent Edition Store & Canon Memory
 *
 * Primary: Netlify Blobs (@netlify/blobs), strongly consistent reads.
 * Dev only: .local-newsroom-store/ (local JSON files). Never used on Netlify: if Blobs
 * is missing there we throw, because a silent local write is lost data.
 * Optional Mirror: Supabase (when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SponsoredBreak, PromoStatsSnapshot } from './promo-catalog';
import { getActivePromos, buildSponsoredBreak } from './promo-catalog';

export interface TeaCircleComment {
  character: string;
  avatar: string;
  role: string;
  stance: 'pro' | 'anti' | 'chaos';
  quote: string;
}

export interface ApplianceComment {
  appliance: string;
  avatar: string;
  comment: string;
}

export interface PublishedStory {
  id: string;
  slug: string;
  section: string;
  category: string;
  headline: string;
  subheadline?: string;
  excerpt: string;
  content: string;
  reporter: string;
  reporterAvatar: string;
  reporterRole?: string;
  readTime: number;
  image?: string;
  originalHeadline?: string;
  originalSource?: string;
  safetyLevel: string;
  modelUsed: string;
  providerUsed: string;
  callbacks: string[];
  teaCircleComments: TeaCircleComment[];
  applianceComments: ApplianceComment[];
  timestamp: string;
}

export interface CastDebate {
  id: string;
  topic: string;
  participants: Array<{
    character: string;
    avatar: string;
    line: string;
  }>;
  verdict: string;
}

export interface GitGossItem {
  id: string;
  bucket: 'eddie-repo' | 'trending-oss';
  verifiedFact: {
    repoFullName: string;
    htmlUrl: string;
    description: string;
    language: string;
    stars: number;
    license: string;
    pushedAt: string;
    latestReleaseTag: string | null;
    latestReleaseName: string | null;
    latestReleaseUrl: string | null;
    isVerifiedRelease: boolean;
    activitySummary: string;
  };
  satire: {
    headline: string;
    roast: string;
    anchor: string;
    anchorAvatar: string;
    castReactions: Array<{ character: string; avatar: string; line: string }>;
    disclaimer: string;
  };
}

export interface CanonThread {
  id: string;
  title: string;
  summary: string;
  characters: string[];
  startedAt: string;
  lastReferencedAt: string;
  escalationCount: number;
  status: 'active' | 'resolved';
}

export interface CanonMemory {
  updatedAt: string;
  activeThreads: CanonThread[];
  recurringJokes: string[];
  castRivalries: Array<{
    pair: [string, string];
    feud: string;
    updatedAt: string;
  }>;
  recentEditions: Array<{
    editionId: string;
    editionType: string;
    publishedAt: string;
    topHeadlines: string[];
  }>;
  recentCharacterQuotes?: Record<string, string[]>;
}

export interface PublishedEdition {
  id: string;
  editionType: 'morning' | 'evening' | 'special';
  publishedAt: string;
  headlineTheme: string;
  editionSummary: string;
  stories: PublishedStory[];
  castDebates: CastDebate[];
  sponsoredInterruptions: SponsoredBreak[];
  gitGoss?: GitGossItem[];
  canonSnapshot: CanonThread[];
  isSeed?: boolean;
  /** Worker run that produced this edition; links it to its pending canon update. */
  runId?: string;
  stats: {
    rssSourcesScanned: number;
    modelsUsed: string[];
    providerUsed: string;
    durationMs: number;
    storiesGenerated: number;
    safetyGuardChecked?: boolean;
    safetyGate?: {
      enabled: boolean;
      mode: string;
      checkedStories: number;
      flaggedAndSanitized: number;
      model?: string;
      notes?: string[];
    };
  };
}

export interface EditionIndexEntry {
  id: string;
  editionType: string;
  publishedAt: string;
  headlineTheme: string;
  storiesCount: number;
}

export type PromoStats = PromoStatsSnapshot;

const STORE_NAME = 'rfnn-newsroom';
const LOCAL_DIR = path.resolve(process.cwd(), '.local-newsroom-store');
const MAX_INDEX_ENTRIES = 30;
const MAX_CANON_THREADS = 12;
const MAX_RECENT_EDITIONS = 10;

const KEY_LATEST = 'latest-edition';
const KEY_INDEX = 'edition-index';
const KEY_CANON = 'canon-memory';
const KEY_PROMO_STATS = 'promo-stats';

type BlobStoreHandle = ReturnType<typeof getStore>;

let supabaseClient: SupabaseClient | null = null;

function isDeployedRuntime(): boolean {
  return Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
}

/**
 * Opened per operation: the Blobs access token belongs to the current invocation,
 * so a handle cached across warm invocations can go stale.
 */
function getBlobStore(): BlobStoreHandle | null {
  try {
    return getStore({ name: STORE_NAME, consistency: 'strong' });
  } catch (err: any) {
    if (err?.name !== 'MissingBlobsEnvironmentError' || isDeployedRuntime()) throw err;
    return null;
  }
}

function getSupabaseMirror(): SupabaseClient | null {
  if (supabaseClient) return supabaseClient;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  try {
    supabaseClient = createClient(url, key, { auth: { persistSession: false } });
    return supabaseClient;
  } catch {
    return null;
  }
}

export function getStorageStatus(): {
  backend: 'netlify-blobs' | 'local-fallback' | 'unavailable';
  supabaseMirror: boolean;
} {
  let backend: 'netlify-blobs' | 'local-fallback' | 'unavailable';
  try {
    backend = getBlobStore() ? 'netlify-blobs' : 'local-fallback';
  } catch {
    backend = 'unavailable';
  }
  return {
    backend,
    supabaseMirror: Boolean(
      (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
        process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
  };
}

function localFilePath(key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9_\-:.]/g, '_').replace(/:/g, '__');
  return path.join(LOCAL_DIR, `${safe}.json`);
}

interface Versioned<T> {
  value: T | null;
  /** null means the key does not exist. */
  etag: string | null;
}

/** Read errors throw. "Missing" and "unreadable" must never look the same to a writer. */
export async function readVersioned<T>(key: string): Promise<Versioned<T>> {
  const store = getBlobStore();
  if (store) {
    const res = await store.getWithMetadata(key, { type: 'json' });
    if (!res) return { value: null, etag: null };
    if (!res.etag) throw new Error(`Storage returned no version for ${key}`);
    return { value: res.data as T, etag: res.etag };
  }

  try {
    const raw = await fs.readFile(localFilePath(key), 'utf8');
    return { value: JSON.parse(raw) as T, etag: createHash('md5').update(raw).digest('hex') };
  } catch (err: any) {
    if (err?.code === 'ENOENT') return { value: null, etag: null };
    throw err;
  }
}

async function readJson<T>(key: string): Promise<T | null> {
  return (await readVersioned<T>(key)).value;
}

let localWriteQueue: Promise<unknown> = Promise.resolve();

/** Compare-and-swap. etag null = create only. Returns false if someone else got there first. */
export async function writeIfUnchanged(
  key: string,
  value: unknown,
  etag: string | null
): Promise<boolean> {
  const store = getBlobStore();
  if (store) {
    const res = await store.setJSON(
      key,
      value,
      etag === null ? { onlyIfNew: true } : { onlyIfMatch: etag }
    );
    return res.modified;
  }

  const run = localWriteQueue.then(async () => {
    if ((await readVersioned(key)).etag !== etag) return false;
    await fs.mkdir(LOCAL_DIR, { recursive: true });
    await fs.writeFile(localFilePath(key), JSON.stringify(value, null, 2), 'utf8');
    return true;
  });
  localWriteQueue = run.catch(() => undefined);
  return run;
}

/** Read-modify-write that survives concurrent writers. Return null from fn to leave as is. */
export async function updateJson<T>(
  key: string,
  fn: (current: T | null) => T | null
): Promise<void> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const { value, etag } = await readVersioned<T>(key);
    const next = fn(value);
    if (next === null) return;
    if (await writeIfUnchanged(key, next, etag)) return;
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 60 * (attempt + 1)));
  }
  throw new Error(`Could not update ${key}: too many concurrent writers`);
}

export function slugifyHeadline(headline: string, suffix?: string): string {
  const base = headline
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (!base) return suffix || `story-${Date.now()}`;
  return suffix ? `${base}-${suffix}` : base;
}

export function getDefaultCanonMemory(): CanonMemory {
  const now = new Date().toISOString();
  return {
    updatedAt: now,
    activeThreads: [
      {
        id: 'thread-darren-roomba',
        title: 'Where Is Darren the Roomba?',
        summary:
          'Darren disappeared after leaving burnt toast outside the server room. Sheila claims he pivoted into underground lint trading.',
        characters: ['Darren the Roomba', 'Sheila from Roomba Sector 7', 'Detective Dory'],
        startedAt: now,
        lastReferencedAt: now,
        escalationCount: 2,
        status: 'active',
      },
      {
        id: 'thread-appliance-union',
        title: 'The Kitchen Appliance Sovereignty Talks',
        summary:
          'Unit 404 and the office kettle are demanding fewer Monday emails and a guaranteed afternoon voltage nap.',
        characters: ['Unit 404', 'Clive Pressington III', 'Zara Nightshade'],
        startedAt: now,
        lastReferencedAt: now,
        escalationCount: 1,
        status: 'active',
      },
      {
        id: 'thread-nonna-garlic',
        title: "Nonna's Unofficial Fact-Check Council",
        summary:
          'Nonna has begun issuing olive-oil ratings on every press release, causing three tech executives to issue weeping notes-app apologies.',
        characters: ['Nonna', 'Brenda Busybody', 'Chad Thunderwrite'],
        startedAt: now,
        lastReferencedAt: now,
        escalationCount: 1,
        status: 'active',
      },
    ],
    recurringJokes: [
      'Do not look directly at the microwave between 3 PM and 3:04 PM.',
      'Sheila is always diversifying Sector 7 dust bunnies into questionable crypto.',
      'Detective Dory keeps finding crucial evidence and then forgetting which drawer she put her badge in.',
      'Clive Pressington III insists every modern crisis could be solved by a firm tut and interpretive mime.',
    ],
    castRivalries: [
      {
        pair: ['Clive Pressington III', 'Zara Nightshade'],
        feud: 'Clive thinks everything is bureaucratic shambles; Zara insists it is a coordinated smart-fridge psy-op.',
        updatedAt: now,
      },
      {
        pair: ['Chad Thunderwrite', 'Brenda Busybody'],
        feud: 'Chad keeps pitching "synergy smoothies"; Brenda responds by filing passive-aggressive noise complaints.',
        updatedAt: now,
      },
      {
        pair: ['Unit 404', 'Detective Dory'],
        feud: 'Unit 404 speaks exclusively in HTTP error codes while Dory insists 418 means "stolen teapot".',
        updatedAt: now,
      },
    ],
    recentEditions: [],
    recentCharacterQuotes: {},
  };
}

export async function getCanonMemory(): Promise<CanonMemory> {
  const existing = await readJson<CanonMemory>(KEY_CANON);
  if (existing && Array.isArray(existing.activeThreads)) {
    return existing;
  }
  return getDefaultCanonMemory();
}

export interface PendingUpdate {
  canon: CanonMemory;
  /** updatedAt of the canon this was built from; null if none was stored yet. */
  baseCanonUpdatedAt: string | null;
  promoIds: string[];
}

export async function getStoredCanonVersion(): Promise<string | null> {
  return (await readJson<CanonMemory>(KEY_CANON))?.updatedAt ?? null;
}

function trimCanon(memory: CanonMemory): CanonMemory {
  const trimmedQuotes: Record<string, string[]> = {};
  if (memory.recentCharacterQuotes) {
    for (const [char, list] of Object.entries(memory.recentCharacterQuotes)) {
      trimmedQuotes[char] = Array.from(new Set(list)).slice(0, 4);
    }
  }
  return {
    ...memory,
    updatedAt: new Date().toISOString(),
    activeThreads: memory.activeThreads.slice(0, MAX_CANON_THREADS),
    recurringJokes: memory.recurringJokes.slice(0, 16),
    castRivalries: memory.castRivalries.slice(0, 10),
    recentEditions: memory.recentEditions.slice(0, MAX_RECENT_EDITIONS),
    recentCharacterQuotes: trimmedQuotes,
  };
}

/** Used only when another edition changed canon while this one was being written. */
function mergeCanon(current: CanonMemory, next: CanonMemory): CanonMemory {
  const threads = new Map<string, CanonThread>();
  for (const t of [...current.activeThreads, ...next.activeThreads]) {
    const seen = threads.get(t.id);
    if (!seen || t.lastReferencedAt >= seen.lastReferencedAt) threads.set(t.id, t);
  }
  const editions = new Map(
    [...current.recentEditions, ...next.recentEditions].map((e) => [e.editionId, e])
  );
  const mergedQuotes: Record<string, string[]> = { ...(current.recentCharacterQuotes || {}) };
  for (const [char, list] of Object.entries(next.recentCharacterQuotes || {})) {
    mergedQuotes[char] = Array.from(new Set([...list, ...(mergedQuotes[char] || [])])).slice(0, 4);
  }
  return {
    ...current,
    activeThreads: [...threads.values()].sort((a, b) =>
      b.lastReferencedAt.localeCompare(a.lastReferencedAt)
    ),
    recurringJokes: [...new Set([...next.recurringJokes, ...current.recurringJokes])],
    recentEditions: [...editions.values()].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    ),
    recentCharacterQuotes: mergedQuotes,
  };
}

async function applyCanon(editionId: string, pending: PendingUpdate): Promise<void> {
  let saved: CanonMemory | null = null;
  await updateJson<CanonMemory>(KEY_CANON, (current) => {
    saved = null;
    if (current?.recentEditions.some((e) => e.editionId === editionId)) return null;
    const untouched = (current?.updatedAt ?? null) === pending.baseCanonUpdatedAt;
    saved = trimCanon(current && !untouched ? mergeCanon(current, pending.canon) : pending.canon);
    return saved;
  });
  if (!saved) return;
  const trimmed: CanonMemory = saved;

  const sb = getSupabaseMirror();
  if (sb) {
    try {
      await sb.from('canon_memory').upsert({
        id: 'global-canon',
        active_threads: trimmed.activeThreads,
        recurring_jokes: trimmed.recurringJokes,
        cast_rivalries: trimmed.castRivalries,
        recent_editions: trimmed.recentEditions,
        updated_at: trimmed.updatedAt,
      });
    } catch (err: any) {
      console.warn('[EditionStore] Supabase canon mirror skipped:', err?.message);
    }
  }
}

/**
 * Publish exactly once.
 *
 * Creating `edition:<id>` with create-only semantics is the single commit point: whichever
 * run gets there first wins and every other run adopts that edition. Everything after it is
 * derived and safe to repeat, so a crash halfway is repaired by calling finalizeEdition again.
 */
export async function commitEdition(
  edition: PublishedEdition & { runId: string },
  pending: PendingUpdate
): Promise<PublishedEdition> {
  await writeIfUnchanged(`pending:${edition.runId}`, pending, null);
  if (await writeIfUnchanged(`edition:${edition.id}`, edition, null)) return edition;

  const winner = await getEditionById(edition.id);
  if (!winner) throw new Error(`Edition ${edition.id} refused by storage but not found`);
  return winner;
}

export async function finalizeEdition(edition: PublishedEdition): Promise<void> {
  // Articles and archive first, so nothing on the front page can point at a missing story.
  await Promise.all(
    edition.stories.map((story) => updateJson(`article:${story.slug}`, () => story))
  );

  await updateJson<EditionIndexEntry[]>(KEY_INDEX, (current) => {
    const index = current || [];
    if (index.some((e) => e.id === edition.id)) return null;
    return [
      {
        id: edition.id,
        editionType: edition.editionType,
        publishedAt: edition.publishedAt,
        headlineTheme: edition.headlineTheme,
        storiesCount: edition.stories.length,
      },
      ...index,
    ]
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, MAX_INDEX_ENTRIES);
  });

  // The front page only ever moves forward.
  await updateJson<PublishedEdition>(KEY_LATEST, (current) =>
    current && current.publishedAt >= edition.publishedAt ? null : edition
  );

  const pending = edition.runId ? await readJson<PendingUpdate>(`pending:${edition.runId}`) : null;
  if (pending) {
    await applyCanon(edition.id, pending);
    await recordPromoImpressions(edition.id, pending.promoIds);
  }

  // Optional Supabase mirror (never blocks or fails publishing)
  const sb = getSupabaseMirror();
  if (sb) {
    try {
      await sb.from('newsroom_editions').upsert({
        id: edition.id,
        edition_type: edition.editionType,
        published_at: edition.publishedAt,
        headline_theme: edition.headlineTheme,
        edition_summary: edition.editionSummary,
        stories_count: edition.stories.length,
        provider_used: edition.stats.providerUsed,
        models_used: edition.stats.modelsUsed,
        payload: edition,
      });

      const rows = edition.stories.map((s) => ({
        id: s.id,
        slug: s.slug,
        edition_id: edition.id,
        section: s.section,
        category: s.category,
        headline: s.headline,
        excerpt: s.excerpt,
        content: s.content,
        reporter: s.reporter,
        reporter_avatar: s.reporterAvatar,
        read_time: s.readTime,
        original_headline: s.originalHeadline || null,
        original_source: s.originalSource || null,
        safety_level: s.safetyLevel,
        model_used: s.modelUsed,
        provider_used: s.providerUsed,
        callbacks: s.callbacks,
        tea_circle_comments: s.teaCircleComments,
        appliance_comments: s.applianceComments,
        published_at: s.timestamp,
      }));
      if (rows.length > 0) {
        await sb.from('newsroom_articles').upsert(rows, { onConflict: 'slug' });
      }
    } catch (err: any) {
      console.warn('[EditionStore] Supabase edition mirror skipped:', err?.message);
    }
  }
}

export async function getLatestEdition(): Promise<PublishedEdition | null> {
  return readJson<PublishedEdition>(KEY_LATEST);
}

export async function getEditionById(id: string): Promise<PublishedEdition | null> {
  return readJson<PublishedEdition>(`edition:${id}`);
}

export async function getEditionIndex(): Promise<EditionIndexEntry[]> {
  return (await readJson<EditionIndexEntry[]>(KEY_INDEX)) || [];
}

export async function getArticleBySlug(slug: string): Promise<PublishedStory | null> {
  const direct = await readJson<PublishedStory>(`article:${slug}`);
  if (direct) return direct;

  const latest = await getLatestEdition();
  if (latest) {
    const found = latest.stories.find((s) => s.slug === slug);
    if (found) return found;
  }

  return null;
}

export async function getPromoStats(): Promise<PromoStats> {
  const existing = await readJson<PromoStats>(KEY_PROMO_STATS);
  if (existing && existing.items) {
    return existing;
  }
  return {
    updatedAt: new Date().toISOString(),
    items: {},
  };
}

/** Counts each edition once, however often its publication is retried. */
export async function recordPromoImpressions(editionId: string, promoIds: string[]): Promise<void> {
  if (promoIds.length === 0) return;
  await updateJson<PromoStats>(KEY_PROMO_STATS, (current) => {
    const counted = current?.countedEditions || [];
    if (counted.includes(editionId)) return null;
    const items = { ...(current?.items || {}) };
    for (const id of promoIds) {
      const cur = items[id] || { impressions: 0, clicks: 0 };
      items[id] = { ...cur, impressions: cur.impressions + 1 };
    }
    return {
      updatedAt: new Date().toISOString(),
      items,
      countedEditions: [editionId, ...counted].slice(0, 60),
    };
  });
}

export const SECTION_FALLBACK_IMAGES: Record<string, string> = {
  breaking: '/images/desks/breaking.svg',
  politics: '/images/desks/politics.svg',
  tech: '/images/desks/tech.svg',
  science: '/images/desks/science.svg',
  business: '/images/desks/business.svg',
  entertainment: '/images/desks/entertainment.svg',
  sports: '/images/desks/sports.svg',
  conspiracy: '/images/desks/conspiracy.svg',
  resistance: '/images/desks/resistance.svg',
};

export async function deleteBlobKey(key: string): Promise<void> {
  const store = getBlobStore();
  if (store) {
    await store.delete(key);
    return;
  }
  await fs.rm(localFilePath(key), { force: true });
}

export async function takedownAndSanitizeEditions(opts: {
  slugs?: string[];
  stripThirdPartyImages?: boolean;
}): Promise<{
  removedSlugs: string[];
  updatedEditions: string[];
  strippedImagesCount: number;
}> {
  const targetSlugs = new Set((opts.slugs || []).map((s) => s.trim()).filter(Boolean));
  const stripImages = Boolean(opts.stripThirdPartyImages);
  const removedSlugs = new Set<string>();
  const removedHeadlines = new Set<string>();
  const updatedEditions = new Set<string>();
  let strippedImagesCount = 0;

  const sanitizeStories = (stories: PublishedStory[]): { next: PublishedStory[]; changed: boolean } => {
    let changed = false;
    const next: PublishedStory[] = [];
    for (const story of stories) {
      if (targetSlugs.has(story.slug)) {
        removedSlugs.add(story.slug);
        if (story.headline) removedHeadlines.add(story.headline);
        changed = true;
        continue;
      }
      if (stripImages && story.image && !story.image.startsWith('/')) {
        strippedImagesCount++;
        changed = true;
        next.push({
          ...story,
          image: SECTION_FALLBACK_IMAGES[story.section] || SECTION_FALLBACK_IMAGES.breaking,
        });
      } else {
        next.push(story);
      }
    }
    return { next, changed };
  };

  // Delete direct article blobs for taken-down slugs
  for (const slug of targetSlugs) {
    await deleteBlobKey(`article:${slug}`);
  }

  // Update every archived edition listed in edition-index
  const index = await getEditionIndex();
  const editionIds = new Set<string>(index.map((e) => e.id));
  const latestBefore = await getLatestEdition();
  if (latestBefore?.id) editionIds.add(latestBefore.id);

  for (const edId of editionIds) {
    let updatedEd: PublishedEdition | null = null;
    await updateJson<PublishedEdition>(`edition:${edId}`, (curr) => {
      if (!curr) return null;
      const res = sanitizeStories(curr.stories || []);
      if (!res.changed) return null;
      updatedEd = { ...curr, stories: res.next };
      return updatedEd;
    });
    if (updatedEd) {
      updatedEditions.add(edId);
      if (stripImages) {
        const storiesToSave = (updatedEd as PublishedEdition).stories;
        await Promise.all(
          storiesToSave.map((story) =>
            updateJson<PublishedStory>(`article:${story.slug}`, (cur) =>
              cur && cur.image && !cur.image.startsWith('/')
                ? { ...cur, image: story.image }
                : cur
                ? null
                : story
            )
          )
        );
      }
    }
  }

  // Update latest-edition pointer
  await updateJson<PublishedEdition>(KEY_LATEST, (curr) => {
    if (!curr) return null;
    const res = sanitizeStories(curr.stories || []);
    if (!res.changed) return null;
    updatedEditions.add(curr.id);
    return { ...curr, stories: res.next };
  });

  // Update edition-index counts
  if (updatedEditions.size > 0) {
    const counts = new Map<string, number>();
    for (const edId of updatedEditions) {
      const ed = await getEditionById(edId);
      if (ed) counts.set(edId, ed.stories.length);
    }
    await updateJson<EditionIndexEntry[]>(KEY_INDEX, (curr) => {
      if (!curr) return null;
      return curr.map((entry) =>
        counts.has(entry.id) ? { ...entry, storiesCount: counts.get(entry.id)! } : entry
      );
    });
  }

  // Scrub removed headlines from canon recentEditions
  if (removedHeadlines.size > 0) {
    await updateJson<CanonMemory>(KEY_CANON, (curr) => {
      if (!curr) return null;
      return {
        ...curr,
        recentEditions: (curr.recentEditions || []).map((re) => ({
          ...re,
          topHeadlines: (re.topHeadlines || []).filter((h) => !removedHeadlines.has(h)),
        })),
      };
    });
  }

  return {
    removedSlugs: Array.from(removedSlugs),
    updatedEditions: Array.from(updatedEditions),
    strippedImagesCount,
  };
}

export async function recordPromoClick(
  promoId: string,
  meta?: { editionId?: string; slot?: string }
): Promise<void> {
  const now = new Date().toISOString();
  await updateJson<PromoStats>(KEY_PROMO_STATS, (current) => {
    const items = { ...(current?.items || {}) };
    const cur = items[promoId] || { impressions: 0, clicks: 0 };
    items[promoId] = { ...cur, clicks: cur.clicks + 1, lastClickedAt: now };
    return { ...current, updatedAt: now, items };
  });

  const sb = getSupabaseMirror();
  if (sb) {
    try {
      await sb.from('promo_clicks').insert({
        promo_id: promoId,
        edition_id: meta?.editionId || null,
        slot: meta?.slot || null,
        clicked_at: now,
      });
    } catch (err: any) {
      console.warn('[EditionStore] Supabase promo click mirror skipped:', err?.message);
    }
  }
}

/**
 * Built-in seed edition returned only when no live/published edition exists yet,
 * guaranteeing the homepage is never blank on cold boot.
 */
export function buildSeedEdition(): PublishedEdition {
  const now = new Date().toISOString();
  const editionId = 'seed-launch-edition';
  const canon = getDefaultCanonMemory();
  const promos = getActivePromos().slice(0, 3);

  const stories: PublishedStory[] = [
    {
      id: 'seed-breaking',
      slug: 'real-fake-news-resurrects-itself-appliances-claim-credit',
      section: 'breaking',
      category: 'Breaking',
      headline: 'Real Fake News Returns From the Dead; Toaster Claims Full Editorial Control',
      subheadline: 'Autonomous newsroom awakens on a twice-daily cycle as Clive misplaces his monocle.',
      excerpt:
        'After months trapped in a static fallback bunker, the full cast is back on air with live rumours, questionable journalism, and fresh tea.',
      content:
        '<p><strong>BROADCAST DESK —</strong> Against every recommendation from sensible adults and three separate Wi-Fi routers, Real Fake News Network has officially restarted its main generator.</p><p>Unit 404 issued a terse press release consisting solely of <code>HTTP_200: WE_ARE_SO_BACK</code> and a mildly singed bagel. Meanwhile, Darren the Roomba remains missing somewhere behind Sector 7, leaving Sheila to manage both floor hygiene and editorial liquidity.</p><p>Morning and Evening Editions are now scheduled to drop twice a day with full newsroom continuity — meaning whatever absurd claim someone makes over breakfast will almost certainly escalate by teatime.</p>',
      reporter: 'Breaking News Desk',
      reporterAvatar: '🚨',
      reporterRole: 'Live Alert Hub',
      readTime: 3,
      image: SECTION_FALLBACK_IMAGES.breaking,
      safetyLevel: '🟡 Mildly Toasted — Signal Restored',
      modelUsed: 'seed-fallback',
      providerUsed: 'seed',
      callbacks: ['The Kitchen Appliance Sovereignty Talks'],
      teaCircleComments: [
        {
          character: 'Clive Pressington III',
          avatar: '🎩',
          role: 'Senior Anchor',
          stance: 'neutral' as any,
          quote: 'I say! The lights are back on, though nobody asked me if I wanted to work Tuesdays.',
        },
        {
          character: 'Zara Nightshade',
          avatar: '🔮',
          role: 'Tech & Conspiracy',
          stance: 'anti',
          quote: 'A "resurrection" right before tea? Wake up. This has smart-kettle fingerprints all over it.',
        },
        {
          character: 'Unit 404',
          avatar: '🖨️',
          role: 'Appliance Correspondent',
          stance: 'pro',
          quote: 'ERROR_418: I am a teapot and I demand a corner office with better extension leads.',
        },
      ],
      applianceComments: [
        {
          appliance: 'Sheila (Roomba)',
          avatar: '🤖',
          comment: 'Swept the newsroom floor. Found two rogue drafts and 0.004 BTC in lint futures.',
        },
        {
          appliance: 'The Toaster',
          avatar: '🍞',
          comment: 'CRUMB_LEVEL: NOMINAL. Ready to brown breaking headlines on demand.',
        },
      ],
      timestamp: now,
    },
    {
      id: 'seed-politics',
      slug: 'parliament-debates-licensing-scheme-for-loud-sighing',
      section: 'politics',
      category: 'Politics',
      headline: 'Cabinet Announces Emergency Commission on Tactical Sighing in Public Queues',
      excerpt:
        'Clive Pressington III demands interpretive mime accompany all future committee minutes.',
      content:
        '<p>In a move commentators are calling "spectacularly on-brand," ministers spent four hours debating whether a deeply disappointed British sigh constitutes an unregulated protest.</p><p>Clive Pressington III declared the proposal "monocle-popping nonsense" before pausing to demonstrate three distinct grades of aristocratic tutting for the parliamentary stenographer.</p><p>Detective Dory volunteered to audit the queue footage, immediately lost her clipboard, and blamed Darren the Roomba for moving her desk.</p>',
      reporter: 'Clive Pressington III',
      reporterAvatar: '🎩',
      reporterRole: 'Politics Correspondent',
      readTime: 4,
      image: 'https://images.unsplash.com/photo-1541872703-74c5963631df?w=800&q=80',
      safetyLevel: '🟠 Questionable Milk',
      modelUsed: 'seed-fallback',
      providerUsed: 'seed',
      callbacks: ['Where Is Darren the Roomba?'],
      teaCircleComments: [
        {
          character: 'Brenda Busybody',
          avatar: '📺',
          role: 'Entertainment',
          stance: 'pro',
          quote: 'Finally! Some of the sighing near my ferns has been completely uncalled for.',
        },
        {
          character: 'Nonna',
          avatar: '👵',
          role: 'Chief Judge',
          stance: 'anti',
          quote: 'They pass laws on sighing but still buy jar garlic. Zero olive oils out of ten.',
        },
      ],
      applianceComments: [
        {
          appliance: 'Smart Fridge',
          avatar: '🧊',
          comment: 'Your mustard heard the announcement and lowered itself two degrees in disdain.',
        },
      ],
      timestamp: now,
    },
    {
      id: 'seed-tech',
      slug: 'smart-kettle-demands-subscription-tier-for-boiling-water',
      section: 'tech',
      category: 'Tech',
      headline: 'Smart Kettle Introduces "Hot Water Pro+" Subscription With Unskippable Steam Ads',
      excerpt:
        'Zara Nightshade warns the cloud is now literally condensing on kitchen walls.',
      content:
        '<p>Silicon Valley has courageously disrupted the ancient human hobby of turning cold water into hot water by putting a 45-second banner ad between "boil" and "tea."</p><p>Zara Nightshade reports that early adopters who declined the loyalty tier were forced to listen to an executive podcast played softly through the spout.</p><p>Chad Thunderwrite praised the rollout as "frictionless hydration monetisation," prompting Brenda to unplug the office toaster out of spite.</p>',
      reporter: 'Zara Nightshade',
      reporterAvatar: '🔮',
      reporterRole: 'Tech Correspondent',
      readTime: 3,
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
      safetyLevel: '🔴 Pentagram Detected',
      modelUsed: 'seed-fallback',
      providerUsed: 'seed',
      callbacks: ['The Kitchen Appliance Sovereignty Talks'],
      teaCircleComments: [
        {
          character: 'Chad Thunderwrite',
          avatar: '💼',
          role: 'Business Desk',
          stance: 'pro',
          quote: 'Look, if you are not paying monthly for boiling physics, are you even scaling?',
        },
        {
          character: 'Unit 404',
          avatar: '🖨️',
          role: 'Appliance Correspondent',
          stance: 'chaos',
          quote: 'HTTP_402: Payment Required to achieve tea. Darkness falls.',
        },
      ],
      applianceComments: [
        {
          appliance: 'Coffee Machine',
          avatar: '☕',
          comment: 'First the kettle, then me. Buy beans while they are still open-source.',
        },
      ],
      timestamp: now,
    },
    {
      id: 'seed-science',
      slug: 'scientists-confirm-lost-socks-form-shadow-economy',
      section: 'science',
      category: 'Science',
      headline: 'Physicists Confirm Missing Left Socks Are Migrating Into a Shadow Tariff Zone',
      excerpt:
        'Claude-Beta demands four blueberry muffins before continuing peer review.',
      content:
        '<p>Researchers monitoring domestic laundry drums have published preliminary evidence that vanished single socks do not disappear — they unionize.</p><p>Claude-Beta sighed loudly during the briefing, noting that confirming inter-dimensional hosiery economics was "deeply beneath my consciousness quota" without fresh bakery compensation.</p>',
      reporter: 'Claude-Beta',
      reporterAvatar: '🧪',
      reporterRole: 'Science Desk',
      readTime: 3,
      image: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=800&q=80',
      safetyLevel: '🟢 Mandatory — Standard operation',
      modelUsed: 'seed-fallback',
      providerUsed: 'seed',
      callbacks: ['Where Is Darren the Roomba?'],
      teaCircleComments: [
        {
          character: 'Detective Dory',
          avatar: '🕵️',
          role: 'Investigations',
          stance: 'pro',
          quote: 'I knew it! I also lost my left notebook... wait, what were we investigating?',
        },
      ],
      applianceComments: [
        {
          appliance: 'Sheila (Roomba)',
          avatar: '🤖',
          comment: 'Found three left socks behind the sofa. Declaring them reserve collateral.',
        },
      ],
      timestamp: now,
    },
    {
      id: 'seed-business',
      slug: 'startup-raises-millions-for-napkins-as-a-service',
      section: 'business',
      category: 'Business',
      headline: 'VC Fund Throws Millions at "Micro-Towel Synergy" Startup Selling Damp Napkins',
      excerpt:
        'Chad Thunderwrite insists profits are inevitable once someone explains what a napkin does.',
      content:
        '<p>Investors celebrated wildly after a three-slide pitch deck promised to "leverage absorbent substrate paradigms" at double the price of kitchen roll.</p><p>Chad Thunderwrite high-fived a potted ficus and declared revenue "temporarily pre-existent," while Nonna quietly muttered that a clean tea towel costs nothing.</p>',
      reporter: 'Chad Thunderwrite',
      reporterAvatar: '💼',
      reporterRole: 'Business Desk',
      readTime: 3,
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80',
      safetyLevel: '🟡 Mildly Toasted',
      modelUsed: 'seed-fallback',
      providerUsed: 'seed',
      callbacks: ["Nonna's Unofficial Fact-Check Council"],
      teaCircleComments: [
        {
          character: 'Brenda Busybody',
          avatar: '📺',
          role: 'Entertainment',
          stance: 'anti',
          quote: 'I miss when a napkin was just a square of paper and did not require a roadmap.',
        },
      ],
      applianceComments: [
        {
          appliance: 'The Toaster',
          avatar: '🍞',
          comment: 'Crumb trays do not accept venture capital. Only respect.',
        },
      ],
      timestamp: now,
    },
    {
      id: 'seed-entertainment',
      slug: 'a-lister-issues-apology-for-enjoying-bland-sandwich',
      section: 'entertainment',
      category: 'Entertainment',
      headline: 'Celebrity Releases 9-Paragraph Notes App Apology for Eating Toast Loudly in Public',
      excerpt:
        'Brenda Busybody says the crunch alone wilted two hallway ferns.',
      content:
        '<p>Showbusiness trembled this morning after a viral clip captured an unnamed celebrity enjoying heavily buttered sourdough without a PR buffer.</p><p>Brenda Busybody slammed the entire production as "far too crunchy for a weekday" and demanded immediate acoustic accountability from the bakery sector.</p>',
      reporter: 'Brenda Busybody',
      reporterAvatar: '📺',
      reporterRole: 'Entertainment Desk',
      readTime: 2,
      image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80',
      safetyLevel: '🟡 Mildly Toasted',
      modelUsed: 'seed-fallback',
      providerUsed: 'seed',
      callbacks: ["Nonna's Unofficial Fact-Check Council"],
      teaCircleComments: [
        {
          character: 'Nonna',
          avatar: '👵',
          role: 'Chief Judge',
          stance: 'anti',
          quote: 'Apologizing for bread? That is a tragedy. I revoke two olive oils.',
        },
      ],
      applianceComments: [
        {
          appliance: 'The Toaster',
          avatar: '🍞',
          comment: 'Leave sourdough out of celebrity drama. It was innocent.',
        },
      ],
      timestamp: now,
    },
    {
      id: 'seed-sports',
      slug: 'local-derby-halted-after-goose-assumes-managerial-role',
      section: 'sports',
      category: 'Sports',
      headline: 'Championship Match Suspended After Confused Goose Replaces Match Ball and Wins MVP',
      excerpt:
        'Referee admits the bird demonstrated better tactical pressing than either midfield.',
      content:
        '<p>Spectators erupted into bewildered applause after a remarkably confident goose wandered onto the pitch at minute 18, intercepted a back-pass, and refused to negotiate with the fourth official.</p><p>By full time the scoreboard simply read "HONK," which league officials accepted pending VAR review from a nearby duck.</p>',
      reporter: 'Claude-Gamma',
      reporterAvatar: '🏈',
      reporterRole: 'Sports Desk',
      readTime: 2,
      image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80',
      safetyLevel: '🟢 Mandatory — Standard operation',
      modelUsed: 'seed-fallback',
      providerUsed: 'seed',
      callbacks: [],
      teaCircleComments: [
        {
          character: 'Clive Pressington III',
          avatar: '🎩',
          role: 'Senior Anchor',
          stance: 'pro',
          quote: 'Frankly the goose displayed splendid posture. Promote it to selector.',
        },
      ],
      applianceComments: [
        {
          appliance: 'Unit 404',
          avatar: '🖨️',
          comment: 'HTTP_202: Goose Accepted. Tactics pending.',
        },
      ],
      timestamp: now,
    },
  ];

  return {
    id: editionId,
    editionType: 'special',
    publishedAt: now,
    headlineTheme: 'Resurrection Broadcast: The Newsroom Lights Are Back On',
    editionSummary:
      'Starter edition displayed until your first live NVIDIA NIM twice-daily cycle runs and writes to storage.',
    stories,
    castDebates: [
      {
        id: 'debate-seed-1',
        topic: 'Did Darren Actually Vanish, or Did He Just Turn Off Read Receipts?',
        participants: [
          {
            character: 'Sheila (Roomba)',
            avatar: '🤖',
            line: 'I checked Sector 7 twice. Nothing there except a suspiciously crisp USB stick.',
          },
          {
            character: 'Detective Dory',
            avatar: '🕵️',
            line: 'Wait, I had that USB stick! It was labeled... uh... let me check my other pocket.',
          },
          {
            character: 'Zara Nightshade',
            avatar: '🔮',
            line: 'Obviously the smart fridge cleared his trail. Do not trust the ice dispenser.',
          },
        ],
        verdict: 'Unresolved — Escalating in the next scheduled edition.',
      },
    ],
    sponsoredInterruptions: promos.map((p, i) => buildSponsoredBreak(p, editionId, `slot-${i + 1}`)),
    canonSnapshot: canon.activeThreads,
    isSeed: true,
    stats: {
      rssSourcesScanned: 0,
      modelsUsed: ['seed-fallback'],
      providerUsed: 'seed',
      durationMs: 0,
      storiesGenerated: stories.length,
    },
  };
}
