/**
 * Check API status - Diagnostic & Live Inference Probe Endpoint
 * GET /.netlify/functions/check-api-status
 * GET /.netlify/functions/check-api-status?probe=1  (runs minimal live inference on every role lane)
 *
 * Never exposes full API keys — prefixes & boolean checks only.
 */

import {
  checkNimStatus,
  checkDeepSeekStatus,
  getActiveProvider,
  isSafetyGuardEnabled,
  getRoleConfig,
  probeLiveRoles,
} from './lib/nim-client-bridge';
import { getStorageStatus, getLatestEdition } from './lib/edition-store';
import { getActivePromos } from './lib/promo-catalog';
import { secretsMatch } from './lib/newsroom-jobs';

export default async (req: Request): Promise<Response> => {
  const responseHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  const wantProbe = new URL(req.url).searchParams.get('probe') === '1';

  // The probe spends inference quota, so it always needs the admin secret.
  if (
    wantProbe &&
    !secretsMatch(req.headers.get('x-newsroom-secret'), process.env.NEWSROOM_ADMIN_SECRET)
  ) {
    return new Response(JSON.stringify({ error: 'Wrong or missing x-newsroom-secret for ?probe=1' }), {
      status: 401,
      headers: responseHeaders,
    });
  }

  const [nimStatus, deepseekStatus, latestEdition, probeResults] = await Promise.all([
    checkNimStatus(),
    checkDeepSeekStatus(),
    // A diagnostic page has to work when storage is the thing that is broken.
    getLatestEdition().catch(() => null),
    wantProbe ? probeLiveRoles() : Promise.resolve(null),
  ]);

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  const activePromos = getActivePromos();

  const status = {
    activeProvider: getActiveProvider(),
    nvidiaNim: {
      configured: nimStatus.configured,
      valid: nimStatus.valid,
      keysPooledCount: nimStatus.keysPooledCount,
      baseUrl: nimStatus.baseUrl,
      modelsCount: nimStatus.modelsCount ?? null,
      roles: nimStatus.roles,
      liveProbe: probeResults,
      sampleModels: nimStatus.sampleModels || [],
      error: nimStatus.error || null,
      status: !nimStatus.configured
        ? 'NOT CONFIGURED'
        : probeResults
          ? Object.values(probeResults).every((r) => r.ok)
            ? 'VERIFIED LIVE (all lanes)'
            : Object.values(probeResults).some((r) => r.ok)
              ? 'PARTIAL LIVE (check liveProbe)'
              : 'PROBE FAILED'
          : nimStatus.valid
            ? 'CATALOG READY (run ?probe=1 to test inference)'
            : 'ERROR',
    },
    safetyGuard: {
      enabledByDefault: true,
      enabled: isSafetyGuardEnabled(),
      model: getRoleConfig('safety').primaryModel,
    },
    deepseek: {
      configured: deepseekStatus.configured,
      valid: deepseekStatus.valid,
      error: deepseekStatus.error || null,
      status: !deepseekStatus.configured
        ? 'NOT CONFIGURED (optional fallback)'
        : deepseekStatus.valid
          ? 'READY (fallback)'
          : 'ERROR',
    },
    storage: getStorageStatus(),
    supabase: {
      configured: !!(supabaseUrl && supabaseKey),
      status: supabaseUrl && supabaseKey ? 'CONFIGURED (optional mirror)' : 'OFFLINE (Blobs primary)',
    },
    latestEdition: latestEdition
      ? {
          id: latestEdition.id,
          editionType: latestEdition.editionType,
          publishedAt: latestEdition.publishedAt,
          headlineTheme: latestEdition.headlineTheme,
          storiesCount: latestEdition.stories.length,
          providerUsed: latestEdition.stats.providerUsed,
          safetyGate: latestEdition.stats.safetyGate || null,
        }
      : null,
    promos: {
      activeCount: activePromos.length,
      placeholderUrlsCount: activePromos.filter((p) => p.placeholderUrl).length,
    },
    adminSecretConfigured: Boolean(process.env.NEWSROOM_ADMIN_SECRET),
    timestamp: new Date().toISOString(),
  };

  return new Response(JSON.stringify(status, null, 2), { status: 200, headers: responseHeaders });
};
