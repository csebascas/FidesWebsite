<template>
  <div class="growth">
    <!-- This week: the numbers that move money -->
    <h2 class="section-title rise" style="--i: 1">Growth</h2>
    <div class="g-tiles rise" style="--i: 1">
      <div v-for="t in tiles" :key="t.label" class="g-tile">
        <span class="g-l">{{ t.label }}</span>
        <span class="g-n" :class="{ gold: t.gold }">{{ loading ? '—' : t.value }}</span>
        <span class="g-d" v-if="t.sub">{{ t.sub }}</span>
      </div>
    </div>
    <p class="g-note" v-if="!loading && swError">Superwall: {{ swError }}</p>

    <div class="g-grid">
      <!-- Paywall by placement (Superwall) -->
      <div class="g-card rise" style="--i: 2">
        <div class="g-h"><span class="ct">Paywall by placement</span><span class="cs">Superwall · 30 days</span></div>
        <div v-if="placements.length" class="g-table">
          <div class="g-row g-head"><span>Placement</span><span>Views</span><span>Trials</span><span>Bought</span><span>Conv.</span></div>
          <div v-for="p in placements" :key="p.placement" class="g-row">
            <span class="g-name">{{ p.placement }}</span>
            <span>{{ p.views }}</span><span>{{ p.trials }}</span><span>{{ p.purchases }}</span>
            <span :class="{ gold: conv(p) >= 5 }">{{ p.views ? conv(p).toFixed(1) + '%' : '—' }}</span>
          </div>
        </div>
        <p class="g-note" v-else>{{ loading ? 'Loading…' : 'No paywall views in the last 30 days.' }}</p>
      </div>

      <!-- Invites and partners -->
      <div class="g-card rise" style="--i: 2">
        <div class="g-h"><span class="ct">Invites and partners</span><span class="cs">30 days</span></div>
        <div class="g-steps" v-if="inv">
          <div v-for="s in inviteSteps" :key="s.label" class="g-step">
            <span class="g-n sm" :class="{ gold: s.gold }">{{ s.value ?? '—' }}</span>
            <span class="g-l">{{ s.label }}</span>
          </div>
        </div>
        <div v-if="partners.length" class="g-table">
          <div class="g-row g-head"><span>Partner</span><span>Joined</span><span>Paying</span><span>Owed</span><span>Paid</span></div>
          <div v-for="p in partners" :key="p.code" class="g-row">
            <span class="g-name">{{ p.name || p.code }}</span>
            <span>{{ p.signups }}</span><span>{{ p.paying }}</span>
            <span :class="{ due: p.balance > 0 }">{{ usd(p.owed) }}</span><span>{{ usd(p.paid) }}</span>
          </div>
        </div>
        <p class="g-note" v-else-if="inv">No partner money yet. Add a deal on the Creators page.</p>
        <div class="g-links">
          <router-link to="/d/downloads">Invites and gift days</router-link>
          <router-link to="/d/creators">Partners, deals and links</router-link>
        </div>
      </div>

      <!-- Onboarding funnel (PostHog) -->
      <div class="g-card rise" style="--i: 3">
        <div class="g-h"><span class="ct">Onboarding, step by step</span><span class="cs">PostHog · 30 days</span></div>
        <div v-if="steps.length" class="g-bars">
          <div v-for="s in steps" :key="s.step" class="g-bar">
            <span class="g-bl">{{ s.label }}</span>
            <span class="g-track"><span class="g-fill" :style="{ width: s.pct + '%' }"></span></span>
            <span class="g-bn">{{ s.people }} <em>{{ s.pct }}%</em></span>
          </div>
        </div>
        <p class="g-note" v-else>{{ phNote }}</p>
      </div>

      <!-- Retention and daily activity (PostHog) -->
      <div class="g-card rise" style="--i: 3">
        <div class="g-h"><span class="ct">Retention and activity</span><span class="cs">PostHog · 14 days</span></div>
        <template v-if="ph">
          <div class="g-steps">
            <div class="g-step"><span class="g-n sm gold">{{ pct(ph.retention?.d1, ph.retention?.cohort) }}</span><span class="g-l">Day 1 back</span></div>
            <div class="g-step"><span class="g-n sm">{{ pct(ph.retention?.d7, ph.retention?.cohort) }}</span><span class="g-l">Day 7 back</span></div>
            <div class="g-step"><span class="g-n sm">{{ ph.retention?.cohort ?? '—' }}</span><span class="g-l">New installs counted</span></div>
          </div>
          <div class="g-spark" v-for="sp in sparks" :key="sp.label">
            <span class="g-bl">{{ sp.label }}</span>
            <Sparkline v-if="sp.points.length > 1" :points="sp.points" :color="sp.color" />
            <span class="g-bn">{{ sp.today }} <em>today</em></span>
          </div>
        </template>
        <p class="g-note" v-else>{{ phNote }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { cachedFetch } from '../../lib/apiCache'
import Sparkline from '../charts/Sparkline.vue'

const loading = ref(true)
const sw = ref<any>(null)
const paywalls = ref<any>(null)
const swError = ref<string | null>(null)
const ph = ref<any>(null)
const inv = ref<any>(null)

const n0 = (v: any) => Number(v) || 0
const fmt = (v: any) => (v == null ? '—' : n0(v).toLocaleString('en-US'))
function usd(cents: number) {
  return `$${(n0(cents) / 100).toFixed(2).replace(/\.00$/, '')}`
}
function pct(a?: number, b?: number) {
  return b ? `${Math.round((n0(a) / b) * 100)}%` : '—'
}
function conv(p: any) {
  return p.views ? ((n0(p.trials) + n0(p.purchases)) / p.views) * 100 : 0
}

const paywallViews7d = computed(() => {
  const days = (paywalls.value?.daily ?? []) as any[]
  return days.slice(-7).reduce((s, d) => s + n0(d.opens), 0)
})

const tiles = computed(() => {
  const t = sw.value
  const views = paywallViews7d.value
  const trials = t?.trials_week
  return [
    { label: 'Paywall views · 7d', value: paywalls.value ? fmt(views) : '—' },
    { label: 'Trials started · 7d', value: fmt(trials), sub: views && trials != null ? `${((n0(trials) / views) * 100).toFixed(1)}% of views` : '' },
    { label: 'Active trials', value: fmt(t?.active_trials) },
    { label: 'Paying', value: t ? fmt(n0(t.paying_monthly) + n0(t.paying_yearly)) : '—', sub: t ? `${fmt(t.paying_yearly)} yearly · ${fmt(t.paying_monthly)} monthly` : '' },
    { label: 'Revenue · 7d', value: t ? `$${n0(t.revenue_week).toFixed(0)}` : '—', gold: true },
    { label: 'Invites claimed · 30d', value: fmt(inv.value?.funnel?.claimed), sub: inv.value ? `${fmt(inv.value.funnel?.paying)} now paying` : '' },
  ]
})

const placements = computed(() =>
  ((paywalls.value?.placements ?? []) as any[]).filter((p) => n0(p.views) > 0).sort((a, b) => n0(b.views) - n0(a.views)).slice(0, 8),
)

const inviteSteps = computed(() => {
  const f = inv.value?.funnel ?? {}
  return [
    { label: 'Store clicks', value: f.storeClicks },
    { label: 'Claimed', value: f.claimed },
    { label: 'First lesson', value: f.firstLesson },
    { label: 'Trial', value: f.trials },
    { label: 'Paying', value: f.paying, gold: true },
  ]
})

const partners = computed(() => {
  const byCode = new Map<string, any>()
  for (const m of (inv.value?.partnerMoney ?? []) as any[]) {
    const p = byCode.get(m.partner_code) ?? { code: m.partner_code, name: m.creator_name, signups: 0, paying: 0, owed: 0, paid: 0, balance: 0 }
    p.signups += n0(m.signups)
    p.paying = Math.max(p.paying, n0(m.paying_users))
    p.owed += n0(m.share_owed_cents) + n0(m.upfront_cents) + n0(m.per_install_cents)
    p.paid += n0(m.paid_cents)
    p.balance += n0(m.balance_cents)
    byCode.set(m.partner_code, p)
  }
  const list = [...byCode.values()]
  // Two partners can share a first name; show their code so the rows can be told apart.
  const seen = new Map<string, number>()
  for (const p of list) seen.set(p.name || p.code, (seen.get(p.name || p.code) ?? 0) + 1)
  for (const p of list) if ((seen.get(p.name || p.code) ?? 0) > 1) p.name = `${p.name} · ${p.code}`
  return list.sort((a, b) => b.balance - a.balance || b.signups - a.signups)
})

const steps = computed(() => {
  const rows = (ph.value?.onboarding ?? []) as any[]
  const top = Math.max(1, ...rows.map((r) => n0(r.people)))
  return rows.map((r) => ({
    step: r.step,
    label: r.name ? r.name.replace(/_/g, ' ') : `Step ${r.step}`,
    people: n0(r.people),
    pct: Math.round((n0(r.people) / top) * 100),
  }))
})

const sparks = computed(() => {
  const d = (ph.value?.daily ?? []) as any[]
  const pick = (k: string) => d.map((r) => n0(r[k]))
  const last = (k: string) => (d.length ? n0(d[d.length - 1][k]) : 0)
  return [
    { label: 'Active people', points: pick('active'), today: last('active'), color: '#264794' },
    { label: 'Sessions', points: pick('sessions'), today: last('sessions'), color: '#3A4468' },
    { label: 'Installs', points: pick('installs'), today: last('installs'), color: '#3A4468' },
    { label: 'Lessons done', points: pick('lessons'), today: last('lessons'), color: '#3A4468' },
    { label: 'Finished onboarding', points: pick('onboarded'), today: last('onboarded'), color: '#264794' },
  ]
})

const phNote = computed(() =>
  loading.value ? 'Loading…' : 'Shows once the PostHog read key and project id are set in Vercel.',
)

onMounted(async () => {
  const [a, b] = await Promise.allSettled([cachedFetch('/api/dashboard?view=insights'), fetch('/api/downloads/stats')])
  try {
    if (a.status === 'fulfilled' && a.value.ok) {
      const d = await a.value.json()
      sw.value = d.superwall
      paywalls.value = d.paywalls
      swError.value = d.superwall_error
      ph.value = d.posthog
    }
  } catch { /* leave empty */ }
  try {
    if (b.status === 'fulfilled' && b.value.ok) inv.value = (await b.value.json()).invites ?? null
  } catch { /* leave empty */ }
  loading.value = false
})
</script>

<style scoped>
.section-title {
  font-family: var(--sans); font-size: 10px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 1.8px; color: var(--text-3); margin: 0 0 6px;
}
.g-tiles { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 10px; }
.g-tile { background: var(--surface); border-radius: 10px; padding: 14px 16px 12px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.g-l { font-family: var(--sans); font-size: 9.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.2px; color: var(--text-3); }
.g-n { font-family: var(--sans); font-size: 22px; font-weight: 700; letter-spacing: -0.3px; color: var(--text); }
.g-n.sm { font-size: 18px; }
.g-d { font-family: var(--sans); font-size: 11px; color: var(--text-2); }
.gold { color: var(--gold-light) !important; }
.due { color: var(--gold-light); font-weight: 600; }
.g-note { font-family: var(--sans); font-size: 12px; color: var(--text-3); margin: 4px 0 0; }
.g-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 12px 0 26px; }
.g-card { background: var(--surface); border-radius: 10px; padding: 16px 18px; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.g-h { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.ct { font-family: var(--serif); font-size: 16px; color: var(--text); }
.cs { font-family: var(--sans); font-size: 11px; color: var(--text-3); }
.g-table { display: flex; flex-direction: column; }
.g-row { display: grid; grid-template-columns: 1.6fr repeat(4, 1fr); gap: 8px; padding: 7px 0; border-top: 1px solid var(--line); font-family: var(--sans); font-size: 12.5px; color: var(--text-2); font-variant-numeric: tabular-nums; }
.g-row > span:not(.g-name) { text-align: right; }
.g-head { border-top: none; font-size: 9.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: var(--text-3); }
.g-head > span:first-child { text-align: left; }
.g-name { color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.g-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(70px, 1fr)); gap: 8px; }
.g-step { display: flex; flex-direction: column; gap: 2px; }
.g-bars, .g-spark { display: flex; flex-direction: column; gap: 7px; }
.g-bar, .g-spark { display: grid; grid-template-columns: 9.5em 1fr 5.5em; align-items: center; gap: 10px; }
.g-spark { flex-direction: row; }
.g-bl { font-family: var(--sans); font-size: 12px; color: var(--text-2); text-transform: capitalize; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.g-track { height: 6px; background: var(--raised); border-radius: 3px; overflow: hidden; }
.g-fill { display: block; height: 100%; background: var(--gold); border-radius: 3px; }
.g-bn { font-family: var(--sans); font-size: 12px; color: var(--text); text-align: right; font-variant-numeric: tabular-nums; }
.g-bn em { font-style: normal; color: var(--text-3); margin-left: 4px; }
.g-links { display: flex; gap: 14px; flex-wrap: wrap; margin-top: auto; }
.g-links a { font-family: var(--sans); font-size: 12px; color: var(--gold-light); text-decoration: none; }
.g-links a:hover { text-decoration: underline; }
@media (max-width: 1100px) { .g-tiles { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 760px) { .g-tiles { grid-template-columns: repeat(2, 1fr); } .g-grid { grid-template-columns: 1fr; } }
</style>
