// THROWAWAY preview branch only: fake data so the admin can be screenshotted
// without signing in. Never merge. Real /api endpoints stay protected.
const days = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 10, 19 + i))
  return d.toISOString().slice(0, 10)
})
const wave = (base: number, amp: number, i: number) => Math.round(base + amp * Math.sin(i / 3) + i * (amp / 10))
const partners = [
  ['RYAN', 'Ryan', '@ryan.fides', 142, 61, 19, 30, 12, 0, true],
  ['ANTH', 'Anthony', '@anthony', 88, 30, 7, 15, 8, 0, false],
  ['LILY', 'Lily', '@lilyprays', 64, 22, 5, 10, 7, 0, false],
  ['MARK', 'Mark', '@markcatholic', 41, 12, 2, 6, 4, 0, false],
  ['TEST', 'Test', '', 3, 1, 0, 1, 0, 0, false],
].map(([code, name, handle, s, j, p, g, t, l, active], i) => ({
  id: String(i), code, creator_name: name, creator_handle: handle, signups: s, joined_pro: j,
  paid_conversions: p, on_grant: g, trials: t, lapsed: l, active, pro_days: 30, avatar_url: null,
}))
const json = (body: any) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
const realFetch = window.fetch.bind(window)
window.fetch = async (input: any, init?: any) => {
  const url = typeof input === 'string' ? input : input.url
  if (!url.startsWith('/api/')) return realFetch(input, init)
  if (url.startsWith('/api/auth/me')) return json({ user: { email: 'admin@example.com' } })
  if (url === '/api/dashboard') return json({
    stats: { total_users: 4812, pro_users: 312, users_week: 146 },
    dau: 412, wau: 1290, mau: 2840, stickiness: 14.5,
    today: { lessons: 1203, reviews: 640, signups: 38, new_pro: 4 },
  })
  if (url.includes('view=retention')) return json({
    dau_mau: days.map((day, i) => ({ day, dau: wave(380, 40, i), wau: wave(1200, 80, i), mau: wave(2700, 90, i), stickiness: 14 })),
  })
  if (url.includes('view=insights')) return json({
    superwall: { active_trials: 41, paying_monthly: 96, paying_yearly: 188, revenue_week: 412 },
    paywalls: { placements: [
      { placement: 'onboarding_end', views: 1840, trials: 112, purchases: 21 },
      { placement: 'lesson_locked', views: 620, trials: 31, purchases: 9 },
      { placement: 'streak_shield', views: 210, trials: 8, purchases: 3 },
    ] },
    posthog: {
      onboarding: ['welcome', 'reason', 'level', 'account', 'paywall', 'first_lesson'].map((name, i) => ({ step: i, name, people: Math.round(1000 * Math.pow(0.82, i)) })),
      retention: { cohort: 840, d1: 143, d7: 59 },
      daily: days.slice(-14).map((_, i) => ({ active: wave(400, 30, i), sessions: wave(900, 60, i), installs: wave(60, 10, i), lessons: wave(1100, 90, i), onboarded: wave(40, 8, i) })),
    },
  })
  if (url.startsWith('/api/downloads/stats')) return json({ invites: { funnel: { storeClicks: 920, claimed: 410, firstLesson: 288, trials: 74, paying: 31 },
    partnerMoney: [{ partner_code: 'RYAN', creator_name: 'Ryan', signups: 142, paying_users: 19, share_owed_cents: 9400, upfront_cents: 6000, per_install_cents: 0, paid_cents: 6000, balance_cents: 9400 }] } })
  if (url.startsWith('/api/admin/rpc')) {
    const body = JSON.parse(init?.body || '{}')
    if (body.table === 'partner_referral_stats') return json({ data: partners })
    if (body.table === 'partner_deals') return json({ data: [{ id: 'd1', partner_code: 'RYAN', deal_type: 'per_post_plus_share', upfront_cents: 2000, revenue_share_pct: 20, share_months: 1, starts_on: '2026-12-18', ends_on: null, notes: '$20 per post + 20% of first payment' }] })
    if (body.action === 'partner_link_status') return json({ data: { active_since: '2026-12-18T16:20:00Z' } })
    if (body.table === 'partner_referral_users') return json({ data: ['Maria', 'John', 'Theresa', 'Paul', 'Clare'].map((n, i) => ({ id: String(i), user_id: String(i), display_name: n, username: n.toLowerCase(), status: ['paid', 'trial', 'on_grant', 'signed_up', 'paid'][i], redeemed_at: '2026-12-1' + i + 'T10:00:00Z' })) })
    if (body.table === 'partner_monthly_content') return json({ data: [{ id: 'm1', month: '2026-12', posts: 3, stories: 5, notes: null }] })
    return json({ data: [] })
  }
  return json({})
}
