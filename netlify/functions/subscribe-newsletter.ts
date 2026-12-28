/**
 * Newsletter Dispatch Signup (Netlify Functions v2)
 *
 * Persists subscribers durably in Netlify Blobs (`newsletter-subscribers`) so signups
 * survive cold starts and separate function instances. Honestly states that outbound
 * email sending activates once the mailer provider is connected.
 */

import { headers } from './lib/shared';
import { updateJson } from './lib/edition-store';

interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
  source: string;
  preferences: {
    daily_digest: boolean;
    breaking_news: boolean;
    promotions: boolean;
  };
}

interface SubscriberStore {
  updatedAt: string;
  subscribers: Record<string, NewsletterSubscriber>;
}

const STORE_KEY = 'newsletter-subscribers';

function jsonRes(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...headers,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== 'POST') {
    return jsonRes(405, { success: false, error: 'Method not allowed' });
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      email?: string;
      preferences?: Partial<NewsletterSubscriber['preferences']>;
    } | null;

    const rawEmail = String(body?.email || '').trim().toLowerCase();
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) || rawEmail.length > 254) {
      return jsonRes(400, { success: false, error: 'Please enter a valid email address.' });
    }

    let alreadySubscribed = false;
    let savedRecord: NewsletterSubscriber | null = null;
    const nowIso = new Date().toISOString();

    await updateJson<SubscriberStore>(STORE_KEY, (current) => {
      const map = { ...(current?.subscribers || {}) };
      if (map[rawEmail]) {
        alreadySubscribed = true;
        savedRecord = map[rawEmail];
        return null;
      }
      const next: NewsletterSubscriber = {
        email: rawEmail,
        subscribedAt: nowIso,
        source: 'website_footer',
        preferences: {
          daily_digest: body?.preferences?.daily_digest ?? true,
          breaking_news: body?.preferences?.breaking_news ?? true,
          promotions: body?.preferences?.promotions ?? false,
        },
      };
      map[rawEmail] = next;
      savedRecord = next;
      return {
        updatedAt: nowIso,
        subscribers: map,
      };
    });

    if (alreadySubscribed) {
      return jsonRes(200, {
        success: true,
        alreadySubscribed: true,
        message: "You're already saved on our dispatch list!",
      });
    }

    return jsonRes(200, {
      success: true,
      alreadySubscribed: false,
      message:
        'Saved to our dispatch list! Daily email drops activate as soon as our outbound mailer goes live.',
      subscriber: savedRecord
        ? {
            email: (savedRecord as NewsletterSubscriber).email,
            subscribedAt: (savedRecord as NewsletterSubscriber).subscribedAt,
          }
        : { email: rawEmail, subscribedAt: nowIso },
    });
  } catch (err: any) {
    console.error('[subscribe-newsletter] Failed:', err?.message || err);
    return jsonRes(500, {
      success: false,
      error: 'Could not save your signup right now. Please try again shortly.',
    });
  }
};
