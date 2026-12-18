import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyAdmin } from '../_lib/auth.js';
import { getAdminClient } from '../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = await verifyAdmin(req, res);
  if (!session) return;

  const supabase = getAdminClient();

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000).toISOString();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000).toISOString();

  // Fetch all clicks from last 90 days for charts
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 86400000).toISOString();

  const [totalAll, totalIos, totalAndroid, todayAll, week, month, recentClicks] = await Promise.allSettled([
    supabase.from('download_clicks').select('*', { count: 'exact', head: true }),
    supabase.from('download_clicks').select('*', { count: 'exact', head: true }).eq('platform', 'ios'),
    supabase.from('download_clicks').select('*', { count: 'exact', head: true }).eq('platform', 'android'),
    supabase.from('download_clicks').select('*', { count: 'exact', head: true }).gte('created_at', todayStart),
    supabase.from('download_clicks').select('*', { count: 'exact', head: true }).gte('created_at', sevenDaysAgo),
    supabase.from('download_clicks').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    supabase.from('download_clicks')
      .select('platform, referrer, utm_source, utm_campaign, country, city, latitude, longitude, created_at')
      .gte('created_at', ninetyDaysAgo)
      .order('created_at', { ascending: false })
      .limit(5000),
  ]);

  const clicks = recentClicks.status === 'fulfilled' ? (recentClicks.value.data ?? []) : [];

  // Daily counts for chart (last 30 days)
  const dailyCounts: Record<string, { ios: number; android: number }> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    dailyCounts[key] = { ios: 0, android: 0 };
  }
  for (const c of clicks) {
    const day = c.created_at.slice(0, 10);
    if (dailyCounts[day]) {
      if (c.platform === 'ios') dailyCounts[day].ios++;
      else if (c.platform === 'android') dailyCounts[day].android++;
    }
  }

  // Top countries
  const countryCounts: Record<string, number> = {};
  for (const c of clicks) {
    if (c.country) countryCounts[c.country] = (countryCounts[c.country] || 0) + 1;
  }
  const topCountries = Object.entries(countryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([country, count]) => ({ country, count }));

  // Top cities
  const cityCounts: Record<string, { count: number; country: string }> = {};
  for (const c of clicks) {
    if (c.city && c.country) {
      const key = `${c.city}, ${c.country}`;
      if (!cityCounts[key]) cityCounts[key] = { count: 0, country: c.country };
      cityCounts[key].count++;
    }
  }
  const topCities = Object.entries(cityCounts)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 20)
    .map(([city, data]) => ({ city, count: data.count }));

  // Top referrers
  const refCounts: Record<string, number> = {};
  for (const c of clicks) {
    const ref = c.referrer || c.utm_source || 'Direct';
    refCounts[ref] = (refCounts[ref] || 0) + 1;
  }
  const topReferrers = Object.entries(refCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([source, count]) => ({ source, count }));

  // Top campaigns
  const campaignCounts: Record<string, number> = {};
  for (const c of clicks) {
    if (c.utm_campaign) campaignCounts[c.utm_campaign] = (campaignCounts[c.utm_campaign] || 0) + 1;
  }
  const topCampaigns = Object.entries(campaignCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([campaign, count]) => ({ campaign, count }));

  // Location pins (deduplicated by city)
  const locationPins: { lat: number; lng: number; city: string; country: string; count: number }[] = [];
  const pinMap: Record<string, { lat: number; lng: number; city: string; country: string; count: number }> = {};
  for (const c of clicks) {
    if (c.latitude && c.longitude && c.city) {
      const key = `${c.city}-${c.country}`;
      if (!pinMap[key]) {
        pinMap[key] = { lat: c.latitude, lng: c.longitude, city: c.city, country: c.country || '', count: 0 };
      }
      pinMap[key].count++;
    }
  }
  locationPins.push(...Object.values(pinMap).sort((a, b) => b.count - a.count).slice(0, 50));

  const count = (r: PromiseSettledResult<any>) => r.status === 'fulfilled' ? r.value.count : null;

  const invites = await inviteFunnel(supabase, clicks, thirtyDaysAgo);

  return res.status(200).json({
    total: count(totalAll),
    ios: count(totalIos),
    android: count(totalAndroid),
    today: count(todayAll),
    week: count(week),
    month: count(month),
    daily: Object.entries(dailyCounts).map(([date, counts]) => ({ date, ...counts })),
    topCountries,
    topCities,
    topReferrers,
    topCampaigns,
    locationPins,
    invites,
  });
}

// ── Invite and partner funnel (last 30 days) ─────────────────────
// Store clicks come from invite pages (utm_source 'invite', code in
// utm_campaign). Claims come from referrals (friend codes) and
// partner_attributions (partner codes). Trials and paying come from
// subscription_events, the Superwall webhook log. Page views and first
// opens live in PostHog, so they're null here.
type Click = { utm_source: string | null; utm_campaign: string | null; created_at: string };

async function inviteFunnel(supabase: ReturnType<typeof getAdminClient>, clicks: Click[], since: string) {
  const inviteClicks = clicks.filter((c) => c.utm_source === 'invite' && c.created_at >= since);
  const [friendsRes, partnersRes, partnerCodesRes, revenueRes] = await Promise.allSettled([
    supabase.from('referrals')
      .select('code, referred_user_id, claimed_at, activation_granted_at')
      .gte('claimed_at', since).limit(5000),
    supabase.from('partner_attributions')
      .select('code, user_id, redeemed_at')
      .gte('redeemed_at', since).limit(5000),
    supabase.from('partner_codes').select('code, creator_name'),
    supabase.rpc('admin_partner_revenue'),
  ]);
  const friends = friendsRes.status === 'fulfilled' ? (friendsRes.value.data ?? []) : [];
  const partners = partnersRes.status === 'fulfilled' ? (partnersRes.value.data ?? []) : [];
  const partnerNames = new Map<string, string>(
    (partnerCodesRes.status === 'fulfilled' ? (partnerCodesRes.value.data ?? []) : [])
      .map((p: { code: string; creator_name: string }) => [p.code, p.creator_name]),
  );

  type Row = { code: string; kind: 'friend' | 'partner'; name: string | null; clicks: number;
    claimed: number; firstLesson: number | null; trials: number; paying: number; users: string[] };
  const rows = new Map<string, Row>();
  const row = (code: string, kind: Row['kind']) => {
    let r = rows.get(code);
    if (!r) {
      r = { code, kind, name: partnerNames.get(code) ?? null, clicks: 0, claimed: 0,
        firstLesson: kind === 'friend' ? 0 : null, trials: 0, paying: 0, users: [] };
      rows.set(code, r);
    }
    return r;
  };
  for (const f of friends) {
    const r = row(f.code, 'friend');
    r.claimed++;
    if (f.activation_granted_at) r.firstLesson = (r.firstLesson ?? 0) + 1;
    r.users.push(f.referred_user_id);
  }
  for (const p of partners) {
    const r = row(p.code, 'partner');
    r.claimed++;
    r.users.push(p.user_id);
  }
  for (const c of inviteClicks) {
    if (!c.utm_campaign) continue;
    row(c.utm_campaign, partnerNames.has(c.utm_campaign) ? 'partner' : 'friend').clicks++;
  }

  // Trials and paying users among everyone who claimed.
  const userIds = [...new Set([...rows.values()].flatMap((r) => r.users))];
  const trialUsers = new Set<string>();
  const payingUsers = new Set<string>();
  for (let i = 0; i < userIds.length; i += 200) {
    const { data } = await supabase.from('subscription_events')
      .select('user_id, event, period_type')
      .in('user_id', userIds.slice(i, i + 200))
      .eq('environment', 'PRODUCTION');
    for (const e of data ?? []) {
      if (e.event === 'initial_purchase' && e.period_type === 'TRIAL') trialUsers.add(e.user_id);
      if (e.period_type === 'NORMAL' && (e.event === 'renewal' || e.event === 'initial_purchase')) {
        payingUsers.add(e.user_id);
      }
    }
  }
  for (const r of rows.values()) {
    r.trials = r.users.filter((u) => trialUsers.has(u)).length;
    r.paying = r.users.filter((u) => payingUsers.has(u)).length;
  }

  const list = [...rows.values()]
    .map(({ users: _u, ...r }) => r)
    .sort((a, b) => b.claimed - a.claimed || b.clicks - a.clicks)
    .slice(0, 50);
  const sum = (k: 'clicks' | 'claimed' | 'trials' | 'paying') => list.reduce((n, r) => n + r[k], 0);
  const ph = await postHogCounts(since);

  return {
    funnel: {
      pageViews: ph?.invite_page_view ?? null,
      storeClicks: inviteClicks.length,
      firstOpens: ph?.invite_link_opened ?? null,
      claimed: sum('claimed'),
      firstLesson: friends.filter((f: { activation_granted_at: string | null }) => f.activation_granted_at).length,
      trials: sum('trials'),
      paying: sum('paying'),
    },
    // iPhone people who tapped "Don't Allow" on the paste prompt, and how
    // many of them added the invite from the one-time catch card.
    paste: ph ? { denied: ph.paste_denied ?? 0, recovered: ph.catch_card ?? 0 } : null,
    codes: list,
    // Null until the partner revenue migration is live.
    partnerMoney: revenueRes.status === 'fulfilled' && !revenueRes.value.error
      ? (revenueRes.value.data ?? [])
      : null,
  };
}

// ── PostHog counts (read side) ───────────────────────────────────
// Off until POSTHOG_PERSONAL_KEY (read-only personal key) and
// POSTHOG_PROJECT_ID are set in Vercel; returns null then.
async function postHogCounts(since: string): Promise<Record<string, number> | null> {
  const key = process.env.POSTHOG_PERSONAL_KEY;
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project || !/^\d+$/.test(project)) return null;
  const host = (process.env.POSTHOG_API_HOST || 'https://us.posthog.com').replace(/\/$/, '');
  const day = since.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const query = `select if(event = 'invite_link_opened' and properties.source = 'catch_card', 'catch_card', event) as e, count() from events
    where event in ('invite_page_view', 'invite_link_opened', 'paste_denied') and timestamp >= toDate('${day}')
    group by e`;
  try {
    const r = await fetch(`${host}/api/projects/${project}/query/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ query: { kind: 'HogQLQuery', query } }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { results?: [string, number][] };
    const out: Record<string, number> = {};
    for (const [e, n] of j.results ?? []) out[e] = Number(n) || 0;
    // Catch-card opens are also invite opens.
    out.invite_link_opened = (out.invite_link_opened ?? 0) + (out.catch_card ?? 0);
    return out;
  } catch {
    return null;
  }
}
