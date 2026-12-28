import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, ShieldCheck, Database, Cpu } from 'lucide-react';

interface ApiStatus {
  activeProvider?: string;
  nvidiaNim?: {
    configured: boolean;
    valid: boolean;
    keysPooledCount: number;
    modelsCount: number | null;
    status: string;
  };
  safetyGuard?: {
    enabled: boolean;
    model: string;
  };
  storage?: {
    backend: 'netlify-blobs' | 'local-fallback' | 'unavailable';
    supabaseMirror: boolean;
  };
  promos?: {
    activeCount: number;
    placeholderUrlsCount: number;
  };
  latestEdition?: {
    id: string;
    editionType: string;
    publishedAt: string;
    storiesCount: number;
    providerUsed: string;
  } | null;
  deepseek?: {
    configured: boolean;
    status: string;
  };
  supabase?: {
    configured: boolean;
    status: string;
  };
  timestamp: string;
}

export function ApiStatusCheck() {
  const [status, setStatus] = useState<ApiStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/.netlify/functions/check-api-status')
      .then(async (res) => {
        const contentType = res.headers.get('content-type');
        if (!contentType?.includes('application/json')) {
          throw new Error('API endpoint not available');
        }
        return res.json();
      })
      .then((data) => {
        setStatus(data);
        setLoading(false);
      })
      .catch(() => {
        setStatus({
          activeProvider: 'local',
          nvidiaNim: {
            configured: false,
            valid: false,
            keysPooledCount: 0,
            modelsCount: null,
            status: 'LOCAL DEV (functions offline)',
          },
          storage: {
            backend: 'local-fallback',
            supabaseMirror: false,
          },
          timestamp: new Date().toISOString(),
        });
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 text-gray-400 text-sm">
        Checking newsroom systems...
      </div>
    );
  }

  if (!status) {
    return null;
  }

  const nimOk = Boolean(status.nvidiaNim?.configured && status.nvidiaNim?.valid);
  const storageBackend = status.storage?.backend || 'unavailable';
  const storageLabel =
    storageBackend === 'netlify-blobs'
      ? 'NETLIFY BLOBS (durable)'
      : storageBackend === 'local-fallback'
        ? 'LOCAL FALLBACK'
        : 'UNAVAILABLE';
  const storageOk = storageBackend !== 'unavailable';
  const allGood = nimOk && storageOk;

  return (
    <div
      className={`border rounded-lg p-4 text-sm ${
        allGood ? 'bg-green-900/20 border-green-700' : 'bg-yellow-900/20 border-yellow-700'
      }`}
    >
      <div className="flex items-center gap-2 mb-3 font-bold">
        {allGood ? (
          <>
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="text-green-400">Newsroom Systems Online</span>
          </>
        ) : (
          <>
            <AlertCircle className="w-5 h-5 text-yellow-400" />
            <span className="text-yellow-400">Newsroom Status Check</span>
          </>
        )}
      </div>

      <div className="space-y-2 font-mono text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-gray-400 inline-flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5" /> NVIDIA NIM:
          </span>
          <span className={nimOk ? 'text-green-400 font-bold' : 'text-yellow-400'}>
            {nimOk
              ? `ONLINE (${status.nvidiaNim?.keysPooledCount ?? 0} keys • ${status.nvidiaNim?.modelsCount ?? '?'} models)`
              : status.nvidiaNim?.status || 'NOT CONFIGURED'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-gray-400 inline-flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" /> Storage:
          </span>
          <span
            className={
              storageBackend === 'netlify-blobs'
                ? 'text-green-400 font-bold'
                : storageBackend === 'local-fallback'
                  ? 'text-yellow-400'
                  : 'text-red-400 font-bold'
            }
          >
            {storageLabel}
          </span>
        </div>

        {status.safetyGuard && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-gray-400 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Safety Gate:
            </span>
            <span className={status.safetyGuard.enabled ? 'text-green-400 font-bold' : 'text-red-400'}>
              {status.safetyGuard.enabled ? 'FAIL-CLOSED (ACTIVE)' : 'DISABLED'}
            </span>
          </div>
        )}

        {status.promos && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-gray-400">PURP Promos:</span>
            <span className="text-gray-200">{status.promos.activeCount} verified links</span>
          </div>
        )}

        {status.latestEdition && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-gray-400">Latest Edition:</span>
            <span className="text-gray-200 truncate">
              {status.latestEdition.id} ({status.latestEdition.storiesCount} stories)
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 text-xs text-gray-500">
        Last checked: {new Date(status.timestamp).toLocaleTimeString()}
      </div>
    </div>
  );
}

export default ApiStatusCheck;
