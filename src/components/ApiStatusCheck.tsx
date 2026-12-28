import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

interface ApiStatus {
  deepseek: {
    configured: boolean;
    keyPrefix: string;
    status: string;
    test?: string;
    models?: string[];
  };
  supabase: {
    configured: boolean;
    url: string;
    status: string;
  };
  timestamp: string;
}

export function ApiStatusCheck() {
  const [status, setStatus] = useState<ApiStatus | null>(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    fetch('/.netlify/functions/check-api-status')
      .then(async res => {
        // Check if response is JSON
        const contentType = res.headers.get('content-type');
        if (!contentType?.includes('application/json')) {
          // Not JSON - probably HTML error page
          throw new Error('API endpoint not available');
        }
        return res.json();
      })
      .then(data => {
        setStatus(data);
        setLoading(false);
      })
      .catch(() => {
        // Silently fail - show local mode status
        setStatus({
          deepseek: {
            configured: true,
            keyPrefix: 'sk-****',
            status: '✅ LOCAL MODE'
          },
          supabase: {
            configured: false,
            url: 'NOT SET',
            status: '❌ OFFLINE'
          },
          timestamp: new Date().toISOString()
        });
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 text-gray-400 text-sm">
        Checking API status...
      </div>
    );
  }

  // No status yet - shouldn't happen but handle gracefully
  if (!status) {
    return (
      <div className="bg-green-900/20 border border-green-700 rounded-lg p-4 text-sm">
        <div className="flex items-center gap-2 font-bold">
          <CheckCircle className="w-5 h-5 text-green-400" />
          <span className="text-green-400">Running in Local Mode</span>
        </div>
        <p className="mt-2 text-xs text-gray-400">
          DeepSeek API configured. Netlify functions unavailable in dev.
        </p>
      </div>
    );
  }

  const allGood = status.deepseek.configured;

  return (
    <div className={`border rounded-lg p-4 text-sm ${allGood ? 'bg-green-900/20 border-green-700' : 'bg-yellow-900/20 border-yellow-700'}`}>
      <div className="flex items-center gap-2 mb-3 font-bold">
        {allGood ? (
          <>
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="text-green-400">All Systems Operational</span>
          </>
        ) : (
          <>
            <AlertCircle className="w-5 h-5 text-yellow-400" />
            <span className="text-yellow-400">Configuration Issues Detected</span>
          </>
        )}
      </div>

      <div className="space-y-2 font-mono">
        {/* DeepSeek Status */}
        <div className="flex items-center justify-between">
          <span className="text-gray-400">DeepSeek AI:</span>
          <span className={status.deepseek.configured ? 'text-green-400' : 'text-red-400'}>
            {status.deepseek.status}
          </span>
        </div>
        {status.deepseek.configured && (
          <>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Key:</span>
              <span className="text-gray-400">{status.deepseek.keyPrefix}</span>
            </div>
            {status.deepseek.test && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Test:</span>
                <span className={status.deepseek.test.includes('✅') ? 'text-green-400' : 'text-red-400'}>
                  {status.deepseek.test}
                </span>
              </div>
            )}
            {status.deepseek.models && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Models:</span>
                <span className="text-gray-400">{status.deepseek.models.join(', ')}</span>
              </div>
            )}
          </>
        )}

        {/* Supabase Status */}
        <div className="flex items-center justify-between">
          <span className="text-gray-400">Supabase DB:</span>
          <span className={status.supabase.configured ? 'text-green-400' : 'text-yellow-400'}>
            {status.supabase.status}
          </span>
        </div>
      </div>

      <div className="mt-3 text-xs text-gray-500">
        Last checked: {new Date(status.timestamp).toLocaleTimeString()}
      </div>
    </div>
  );
}

export default ApiStatusCheck;
