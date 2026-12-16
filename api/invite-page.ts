import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdminClient } from './_lib/supabase.js';

// GET /i/<code> (rewritten here in vercel.json)
//
// Link previews (iMessage, WhatsApp, Instagram) read the HTML's meta tags and
// run no scripts, so the SPA's own titles never reach them. This serves the
// built index.html with the invite's own title ("Sebastian invited you to
// Fides") and leaves everything else to the Vue page as before. Any failure
// falls back to the plain index.html, so the page itself never breaks.

const FALLBACK_TITLE = 'You’ve been invited to Fides';
const DESCRIPTION = 'A Catholic app for daily theology and prayer, a few minutes a day.';

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;',
  );
}

export function withInviteMeta(html: string, title: string, url: string): string {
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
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
