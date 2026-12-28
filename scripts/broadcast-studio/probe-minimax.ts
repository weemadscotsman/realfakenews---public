/**
 * MiniMax Grandfathered Entitlement Probe (Manual CLI — never runs in build/deploy)
 *
 *   1. Add MINIMAX_API_KEY=... (and optional MINIMAX_GROUP_ID=...) to .env
 *   2. Run: npx tsx scripts/broadcast-studio/probe-minimax.ts
 *
 * Tests minimal Speech 2.8 (t2a_v2) + Text/Models availability without topping up
 * or assuming which endpoints share subscription quota. Never prints the API key.
 */

try {
  process.loadEnvFile('.env');
} catch {
  // Ignore if exported directly
}

const API_KEY = process.env.MINIMAX_API_KEY || '';
const GROUP_ID = process.env.MINIMAX_GROUP_ID || '';
const BASE_URL = (process.env.MINIMAX_BASE_URL || 'https://api.minimax.io').replace(/\/+$/, '');

if (!API_KEY) {
  console.log('NO_MINIMAX_API_KEY: Add MINIMAX_API_KEY to .env and re-run this probe.');
  process.exit(0);
}

interface ProbeResult {
  check: string;
  httpStatus: number;
  latencyMs: number;
  ok: boolean;
  detail: string;
}

async function probeModels(): Promise<ProbeResult> {
  const start = Date.now();
  try {
    const res = await fetch(`${BASE_URL}/v1/models`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
      signal: AbortSignal.timeout(12000),
    });
    const text = await res.text();
    let detail = `bytes=${text.length}`;
    try {
      const json = JSON.parse(text);
      if (Array.isArray(json.data)) {
        detail = `models=${json.data.length} sample=${json.data
          .slice(0, 6)
          .map((m: any) => m.id)
          .join(',')}`;
      } else if (json.base_resp?.status_msg) {
        detail = `status_code=${json.base_resp.status_code} msg=${json.base_resp.status_msg}`;
      }
    } catch {
      detail = text.slice(0, 120);
    }
    return {
      check: 'GET /v1/models',
      httpStatus: res.status,
      latencyMs: Date.now() - start,
      ok: res.ok,
      detail,
    };
  } catch (err: any) {
    return {
      check: 'GET /v1/models',
      httpStatus: 0,
      latencyMs: Date.now() - start,
      ok: false,
      detail: err?.message || String(err),
    };
  }
}

async function probeSpeech28(): Promise<ProbeResult> {
  const start = Date.now();
  const qs = GROUP_ID ? `?GroupId=${encodeURIComponent(GROUP_ID)}` : '';
  try {
    const res = await fetch(`${BASE_URL}/v1/t2a_v2${qs}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'speech-2.8-hd',
        text: 'Breaking news from Clive Pressington the Third.',
        stream: false,
        voice_setting: {
          voice_id: 'British_Gentleman',
          speed: 1.0,
          vol: 1.0,
          pitch: 0,
        },
        audio_setting: {
          sample_rate: 32000,
          bitrate: 128000,
          format: 'mp3',
          channel: 1,
        },
      }),
      signal: AbortSignal.timeout(20000),
    });
    const text = await res.text();
    let ok = false;
    let detail = text.slice(0, 180);
    try {
      const json = JSON.parse(text);
      const hexLen = typeof json?.data?.audio === 'string' ? json.data.audio.length : 0;
      const code = json?.base_resp?.status_code;
      const msg = json?.base_resp?.status_msg || '';
      ok = res.ok && code === 0 && hexLen > 0;
      detail = `status_code=${code} audio_bytes=${Math.floor(hexLen / 2)} msg="${msg}"`;
    } catch {
      detail = text.slice(0, 160);
    }
    return {
      check: 'POST /v1/t2a_v2 (speech-2.8-hd)',
      httpStatus: res.status,
      latencyMs: Date.now() - start,
      ok,
      detail,
    };
  } catch (err: any) {
    return {
      check: 'POST /v1/t2a_v2 (speech-2.8-hd)',
      httpStatus: 0,
      latencyMs: Date.now() - start,
      ok: false,
      detail: err?.message || String(err),
    };
  }
}

async function probeVideoCatalog(): Promise<ProbeResult> {
  const start = Date.now();
  try {
    // Non-billing read-only check on a fake task ID to verify auth + endpoint reachability
    const res = await fetch(`${BASE_URL}/v1/query/video_generation?task_id=probe_nonexistent`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
      signal: AbortSignal.timeout(12000),
    });
    const text = await res.text();
    return {
      check: 'GET /v1/query/video_generation (auth check, $0 spend)',
      httpStatus: res.status,
      latencyMs: Date.now() - start,
      ok: res.status !== 401 && res.status !== 403 && res.status !== 0,
      detail: text.slice(0, 160),
    };
  } catch (err: any) {
    return {
      check: 'GET /v1/query/video_generation (auth check, $0 spend)',
      httpStatus: 0,
      latencyMs: Date.now() - start,
      ok: false,
      detail: err?.message || String(err),
    };
  }
}

async function main() {
  console.log(`[MiniMax Probe] Base URL: ${BASE_URL}`);
  console.log(`[MiniMax Probe] Group ID set: ${Boolean(GROUP_ID)}`);
  const results = await Promise.all([probeModels(), probeSpeech28(), probeVideoCatalog()]);
  console.log('\n=== ENTITLEMENT RESULTS ===');
  for (const r of results) {
    console.log(`${r.ok ? 'GO   ' : 'NO-GO'} | ${r.check} | HTTP ${r.httpStatus} | ${r.latencyMs}ms | ${r.detail}`);
  }
  console.log('\nReminder: Do NOT top up until you confirm which endpoints are covered by your subscription.');
}

main().catch((err) => {
  console.error('[MiniMax Probe] Error:', err);
  process.exit(1);
});
