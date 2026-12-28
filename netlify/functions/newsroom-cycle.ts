/**
 * Manual control for the newsroom.
 *
 * GET            latest published edition summary (public)
 * GET  ?job=ID   job record / receipt (needs the admin secret)
 * POST {edition} start an edition in the background (needs the admin secret), returns 202
 *
 * Without NEWSROOM_ADMIN_SECRET set, the two protected calls are refused, not opened up.
 */

import { headers } from './lib/shared';
import { getLatestEdition, takedownAndSanitizeEditions } from './lib/edition-store';
import { dispatchEdition, getJob, secretsMatch, type EditionType } from './lib/newsroom-jobs';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'Cache-Control': 'no-store' } });

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'GET' && req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const url = new URL(req.url);
  const jobId = url.searchParams.get('job');
  const allowed = secretsMatch(
    req.headers.get('x-newsroom-secret'),
    process.env.NEWSROOM_ADMIN_SECRET
  );

  try {
    if (req.method === 'GET' && !jobId) {
      const latest = await getLatestEdition();
      if (!latest) return json(200, { success: true, published: false });
      return json(200, {
        success: true,
        published: true,
        editionId: latest.id,
        editionType: latest.editionType,
        publishedAt: latest.publishedAt,
        headlineTheme: latest.headlineTheme,
        storiesGenerated: latest.stories.length,
        stats: latest.stats,
      });
    }

    if (!allowed) return json(401, { error: 'Wrong or missing x-newsroom-secret' });

    if (jobId) {
      const job = await getJob(jobId);
      if (!job) return json(404, { error: `No job called ${jobId}` });
      const { token: _token, ...visible } = job;
      return json(200, { success: true, job: visible });
    }

    const body = (await req.json().catch(() => null)) as {
      action?: string;
      slugs?: unknown;
      stripThirdPartyImages?: unknown;
      edition?: string;
      sections?: unknown;
    } | null;

    if (body?.action === 'takedown') {
      const slugs = Array.isArray(body.slugs) ? body.slugs.map(String) : [];
      const result = await takedownAndSanitizeEditions({
        slugs,
        stripThirdPartyImages: Boolean(body.stripThirdPartyImages),
      });
      return json(200, { success: true, action: 'takedown', ...result });
    }

    const edition = body?.edition ?? 'special';
    if (!['morning', 'evening', 'special'].includes(edition)) {
      return json(400, { error: 'edition must be morning, evening or special' });
    }
    const sections = Array.isArray(body?.sections) ? body.sections.map(String) : undefined;
    const result = await dispatchEdition(edition as EditionType, url.origin, sections);
    return json(result.outcome === 'started' ? 202 : 200, { success: true, ...result });
  } catch (err: any) {
    console.error('[newsroom-cycle]', err);
    return json(500, { error: 'Newsroom call failed', details: String(err?.message || err) });
  }
};
