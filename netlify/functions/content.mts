import { createHmac, timingSafeEqual } from 'node:crypto';

const TABLE = 'portfolio_content';
const ROW_ID = 'site';

function verifyToken(token: string | null): boolean {
  const secret = Netlify.env.get('SESSION_SECRET');
  if (!token || !secret) return false;

  const [expiresAtStr, signature] = token.split('.');
  if (!expiresAtStr || !signature) return false;

  const expectedSignature = createHmac('sha256', secret).update(expiresAtStr).digest('hex');
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  const expiresAt = Number(expiresAtStr);
  return Number.isFinite(expiresAt) && Date.now() < expiresAt;
}

/** Supabase REST origin plus the server-only key; never exposed to the browser. */
function supabase() {
  const url = Netlify.env.get('SUPABASE_URL');
  const key = Netlify.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return { origin: parsed.origin, key };
  } catch {
    return null;
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export default async (req: Request) => {
  const db = supabase();
  if (!db) return json({ error: 'Content store is not configured.' }, 503);

  const headers = { apikey: db.key, Authorization: `Bearer ${db.key}` };

  if (req.method === 'GET') {
    const response = await fetch(
      `${db.origin}/rest/v1/${TABLE}?id=eq.${ROW_ID}&select=content`,
      { headers },
    ).catch(() => null);
    if (!response || !response.ok) return json({ error: 'Content store unavailable.' }, 502);
    const rows = (await response.json()) as Array<{ content?: unknown }>;
    return json(rows[0]?.content ?? null);
  }

  if (req.method === 'PUT') {
    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!verifyToken(token)) return json({ error: 'Unauthorized' }, 401);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    if (!body || typeof body !== 'object' || !Array.isArray((body as { projects?: unknown }).projects)) {
      return json({ error: 'Content must be an object with a projects list' }, 400);
    }

    const response = await fetch(`${db.origin}/rest/v1/${TABLE}`, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ id: ROW_ID, content: body, updated_at: new Date().toISOString() }),
    }).catch(() => null);

    if (!response || !response.ok) return json({ error: 'Could not save content.' }, 502);
    return json({ ok: true });
  }

  return json({ error: 'Method not allowed' }, 405);
};
