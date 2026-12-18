import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdminClient } from '../_lib/supabase.js';
import { getReferralTerms, rewardSentence } from '../_lib/referral.js';

// GET /api/invite/<code>
//
// Returns the inviter's display name + avatar so the /i/<code> landing page
// can render "<Sebastian> invited you to Fides". Calls the Supabase RPC
// `lookup_invite_code(p_code)` which is granted to anon.
//
// 404 if the code doesn't resolve. Public, no auth.

// GET /i/<code> is rewritten to /api/invite/<code>?page=1 (vercel.json).
// Link previews (iMessage, WhatsApp, Instagram) read the HTML's meta tags and
// run no scripts, so this serves the built index.html with the invite's own
// title ("Sebastian invited you to Fides"). Any failure serves the plain page.
// Kept in this file because the Hobby plan allows 12 functions.
const FALLBACK_TITLE = 'You’ve been invited to Fides';
const DESCRIPTION = 'A Catholic app for daily theology and prayer, a few minutes a day.';

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;',
  );
}

function withInviteMeta(html: string, title: string, url: string): string {
  const t = esc(title);
  const d = esc(DESCRIPTION);
  const u = esc(url);
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${u}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${u}$2`);
}

async function servePage(req: VercelRequest, res: VercelResponse) {
  const raw = req.query.code;
  const code = (Array.isArray(raw) ? raw[0] : raw)?.toString().toUpperCase().trim() ?? '';
  const valid = /^[0-9A-Z]{3,32}$/.test(code);
  const origin = 'https://joinfides.com';

  let html: string;
  try {
    const r = await fetch(`${origin}/index.html`);
    html = await r.text();
  } catch {
    res.redirect(302, `${origin}/download`);
    return;
  }

  let title = FALLBACK_TITLE;
  if (valid) {
    try {
      const { data } = await getAdminClient()
        .rpc('lookup_invite_code', { p_code: code })
        .maybeSingle();
      const name = (data as { inviter_name: string | null } | null)?.inviter_name?.trim();
      const first = name ? name.split(/\s+/)[0].slice(0, 40) : '';
      if (first) title = `${first} invited you to Fides`;
    } catch {
      /* keep the plain title */
    }
  }

  const url = valid ? `${origin}/i/${code}` : origin;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');
  res.status(200).send(withInviteMeta(html, title, url));
}

// GET /api/partner/<token> is rewritten to /api/invite/<token>?partner=1
// (vercel.json). Read-only partner page data for one private link: counts and
// money only, never user names or emails. Also here because of the 12-function
// limit. The token is checked against a stored SHA-256 hash in the database.
async function servePartner(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const raw = req.query.code;
  const token = (Array.isArray(raw) ? raw[0] : raw)?.toString().trim().toLowerCase() ?? '';
  if (!/^[0-9a-f]{64}$/.test(token)) {
    res.status(404).json({ error: 'not_found' });
    return;
  }
  try {
    const { data, error } = await getAdminClient().rpc('partner_page', { p_token: token });
    if (error) {
      // Before the partner migration is live the function doesn't exist yet.
      const missing = error.code === 'PGRST202' || error.code === '42883';
      if (!missing) console.error('partner_page error:', error.code);
      res.status(missing ? 503 : 500).json({ error: missing ? 'not_ready' : 'server_error' });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    res.status(200).json(data);
  } catch {
    res.status(500).json({ error: 'server_error' });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET' && req.query.partner === '1') {
    await servePartner(req, res);
    return;
  }
  if (req.method === 'GET' && req.query.page === '1') {
    await servePage(req, res);
    return;
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const rawCode = req.query.code;
  const code = (Array.isArray(rawCode) ? rawCode[0] : rawCode)?.toString().toUpperCase().trim();
  if (!code || code.length < 3 || code.length > 32) {
    res.status(400).json({ error: 'invalid_code' });
    return;
  }

  try {
    const supabase = getAdminClient();
    const { data, error } = await supabase
      .rpc('lookup_invite_code', { p_code: code })
      .maybeSingle();

    if (error) {
      console.error('lookup_invite_code error:', error);
      res.status(500).json({ error: 'server_error' });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'not_found' });
      return;
    }

    const terms = await getReferralTerms(supabase);

    // Cache for 5 minutes — code → name binding is stable.
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');
    res.status(200).json({
      code,
      inviter_name: (data as { inviter_name: string | null }).inviter_name,
      inviter_avatar_url: (data as { inviter_avatar_url: string | null }).inviter_avatar_url,
      reward_line: rewardSentence(terms),
    });
  } catch (e) {
    console.error('invite lookup exception:', e);
    res.status(500).json({ error: 'server_error' });
  }
}
