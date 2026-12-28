/**
 * One durable job per edition slot.
 *
 * The job id IS the edition id (morning-2026-12-28), so a schedule that fires twice, a
 * Netlify retry and a manual click all land on the same record. The finished record is the
 * receipt for that edition.
 */

import { randomUUID, timingSafeEqual, createHash } from 'node:crypto';
import { readVersioned, writeIfUnchanged } from './edition-store';

export type EditionType = 'morning' | 'evening' | 'special';

export interface NewsroomJob {
  id: string;
  editionType: EditionType;
  sections?: string[];
  status: 'queued' | 'running' | 'published' | 'held' | 'failed';
  /** Proves to the worker that the call came from our own dispatcher. */
  token: string;
  attempts: number;
  runId?: string;
  leaseUntil?: string;
  createdAt: string;
  updatedAt: string;
  error?: string;
  receipt?: {
    publishedAt: string;
    runId?: string;
    stories: number;
    removedBySafety: number;
    safetyModel?: string;
    durationMs: number;
  };
}

const MAX_ATTEMPTS = 6;
/** Longer than the 15 minute background limit, so a live run can never lose its lease. */
const LEASE_MS = 16 * 60 * 1000;

const jobKey = (id: string) => `job:${id}`;

export function editionIdFor(type: EditionType, now = new Date()): string {
  const iso = now.toISOString();
  const day = iso.slice(0, 10);
  return type === 'special' ? `special-${day}-${iso.slice(11, 16).replace(':', '')}` : `${type}-${day}`;
}

export function secretsMatch(provided: unknown, expected: string | undefined): boolean {
  if (typeof provided !== 'string' || !provided || !expected) return false;
  const hash = (v: string) => createHash('sha256').update(v).digest();
  return timingSafeEqual(hash(provided), hash(expected));
}

export async function getJob(id: string): Promise<NewsroomJob | null> {
  return (await readVersioned<NewsroomJob>(jobKey(id))).value;
}

function hasLiveLease(job: NewsroomJob): boolean {
  return job.status === 'running' && Date.parse(job.leaseUntil || '') > Date.now();
}

export async function ensureJob(
  id: string,
  editionType: EditionType,
  sections?: string[]
): Promise<NewsroomJob> {
  const now = new Date().toISOString();
  const job: NewsroomJob = {
    id,
    editionType,
    ...(sections ? { sections } : {}),
    status: 'queued',
    token: randomUUID(),
    attempts: 0,
    createdAt: now,
    updatedAt: now,
  };
  if (await writeIfUnchanged(jobKey(id), job, null)) return job;
  const existing = await getJob(id);
  if (!existing) throw new Error(`Job ${id} exists but could not be read`);
  return existing;
}

export type DispatchResult = {
  jobId: string;
  outcome: 'started' | 'already-running' | 'already-published' | 'out-of-attempts';
};

/** Creates or reuses the slot's job, then hands it to the background worker. */
export async function dispatchEdition(
  editionType: EditionType,
  origin: string,
  sections?: string[]
): Promise<DispatchResult> {
  const id = editionIdFor(editionType);
  const job = await ensureJob(id, editionType, sections);
  if (job.status === 'published') return { jobId: id, outcome: 'already-published' };
  if (hasLiveLease(job)) return { jobId: id, outcome: 'already-running' };
  if (job.attempts >= MAX_ATTEMPTS) return { jobId: id, outcome: 'out-of-attempts' };

  const res = await fetch(new URL('/.netlify/functions/newsroom-worker-background', origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobId: id, token: job.token }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Background worker refused the job (HTTP ${res.status})`);
  return { jobId: id, outcome: 'started' };
}

export type Claim =
  | { ok: true; job: NewsroomJob; runId: string }
  | { ok: false; reason: 'unknown-job' | 'bad-token' | 'published' | 'busy' | 'out-of-attempts' };

/** Exactly one caller can win this for a given version of the job record. */
export async function claimJob(id: string, token: unknown): Promise<Claim> {
  const { value: job, etag } = await readVersioned<NewsroomJob>(jobKey(id));
  if (!job) return { ok: false, reason: 'unknown-job' };
  if (!secretsMatch(token, job.token)) return { ok: false, reason: 'bad-token' };
  if (job.status === 'published') return { ok: false, reason: 'published' };
  if (hasLiveLease(job)) return { ok: false, reason: 'busy' };
  if (job.attempts >= MAX_ATTEMPTS) return { ok: false, reason: 'out-of-attempts' };

  const runId = randomUUID();
  const claimed: NewsroomJob = {
    ...job,
    status: 'running',
    runId,
    attempts: job.attempts + 1,
    leaseUntil: new Date(Date.now() + LEASE_MS).toISOString(),
    updatedAt: new Date().toISOString(),
    error: undefined,
  };
  if (!(await writeIfUnchanged(jobKey(id), claimed, etag))) return { ok: false, reason: 'busy' };
  return { ok: true, job: claimed, runId };
}

/** Only the run that holds the job may close it. */
export async function closeJob(
  id: string,
  runId: string,
  patch: Pick<NewsroomJob, 'status'> & Partial<Pick<NewsroomJob, 'error' | 'receipt'>>
): Promise<void> {
  const { value: job, etag } = await readVersioned<NewsroomJob>(jobKey(id));
  if (!job || job.runId !== runId) return;
  await writeIfUnchanged(
    jobKey(id),
    { ...job, ...patch, leaseUntil: undefined, updatedAt: new Date().toISOString() },
    etag
  );
}
