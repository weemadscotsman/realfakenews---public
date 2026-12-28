/**
 * Background worker (up to 15 minutes): claim the job, write the edition, review it, publish it once.
 *
 * Throwing on failure is deliberate: Netlify then retries a background function after one
 * minute and again two minutes later, and the job record keeps those retries safe.
 */

import { claimJob, closeJob } from './lib/newsroom-jobs';
import { generateEdition, EditionHeldError } from './lib/newsroom-engine';
import { commitEdition, finalizeEdition, getEditionById } from './lib/edition-store';

export default async (req: Request): Promise<void> => {
  const { jobId, token } = (await req.json().catch(() => ({}))) as { jobId?: string; token?: string };
  if (typeof jobId !== 'string' || !jobId) return console.warn('[Worker] Call without a job id');

  const claim = await claimJob(jobId, token);
  if (!claim.ok) return console.log(`[Worker] ${claim.reason}: nothing to do`);

  const { job, runId } = claim;
  try {
    // If an earlier run committed and then died, finish that edition instead of writing another.
    let edition = await getEditionById(job.id);
    if (!edition) {
      const generated = await generateEdition({
        editionId: job.id,
        runId,
        editionType: job.editionType,
        sections: job.sections,
      });
      edition = await commitEdition(generated.edition, generated.pending);
    }
    await finalizeEdition(edition);
    await closeJob(job.id, runId, {
      status: 'published',
      receipt: {
        publishedAt: edition.publishedAt,
        runId: edition.runId,
        stories: edition.stories.length,
        removedBySafety: edition.stats.safetyGate?.flaggedAndSanitized ?? 0,
        safetyModel: edition.stats.safetyGate?.model,
        durationMs: edition.stats.durationMs,
      },
    });
    console.log(`[Worker] Published ${edition.id} with ${edition.stories.length} stories`);
  } catch (err: any) {
    const held = err instanceof EditionHeldError;
    const message = String(err?.message || err).slice(0, 500);
    console.error(`[Worker] ${job.id} ${held ? 'held' : 'failed'}: ${message}`);
    await closeJob(job.id, runId, { status: held ? 'held' : 'failed', error: message });
    throw err;
  }
};
