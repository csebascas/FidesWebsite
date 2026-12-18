<template>
  <div class="wb">
    <Teleport defer to="#topbar-actions">
      <span class="top-date">{{ today }}</span>
    </Teleport>

    <!-- A failed fetch says so instead of blanking the page to dashes -->
    <div v-if="loadError" class="err-banner">
      <span class="ind red"></span>
      <span class="err-msg">Couldn't load dashboard data. {{ loadError }}</span>
      <button class="err-retry" @click="loadAll">Retry</button>
    </div>

    <!-- KPI strip -->
    <section class="kpis">
      <div v-for="k in kpis" :key="k.label" class="kpi">
        <div class="kpi-l"><span>{{ k.label }}</span><span v-if="k.side" class="kpi-side">{{ k.side }}</span></div>
        <div class="kpi-n" :class="{ accent: k.accent }">
          <span v-if="loading" class="sk"></span><template v-else>{{ k.value }}</template>
        </div>
        <div class="kpi-spark">
          <Sparkline v-if="k.spark.length > 1" :points="k.spark" :color="k.accent ? '#264794' : '#3A4468'" />
        </div>
      </div>
    </section>

    <!-- Chart + Needs you -->
    <section class="row two">
      <div class="panel">
        <div class="ph"><h3>Daily and monthly active people</h3><span>Last 30 days</span></div>
        <div class="chart">
          <LineChart v-if="dauMau.length > 1" :series="dauMauSeries" :y-max="dauMauMax" :x-labels="dauMauXLabels" :height="220" />
          <p v-else class="empty">{{ loading ? 'Loading…' : 'No activity series yet.' }}</p>
        </div>
        <div class="legend">
          <span><i style="background:#264794"></i>Daily {{ fmt(ns.dau) }}</span>
          <span><i style="background:#9AA0B8"></i>Monthly {{ fmt(ns.mau) }}</span>
          <span class="legend-r">Stickiness {{ ns.stickiness != null ? ns.stickiness + '%' : '—' }}</span>
        </div>
      </div>

      <div class="panel">
        <div class="ph"><h3>Needs you</h3><span>{{ needs.length ? needs.length + ' open' : 'All clear' }}</span></div>
        <div class="list">
          <template v-for="n in needs" :key="n.text">
            <router-link v-if="n.to" :to="n.to" class="it">
              <span class="ind" :class="n.tone"></span><span class="it-t">{{ n.text }}</span><span class="it-s">{{ n.where }}</span>
            </router-link>
            <div v-else class="it">
              <span class="ind" :class="n.tone"></span><span class="it-t">{{ n.text }}</span><span class="it-s">{{ n.where }}</span>
            </div>
          </template>
          <div v-if="!loading && !needs.length" class="it muted"><span class="ind green"></span>Nothing needs you right now.</div>
          <div v-if="loading" class="it muted">Loading…</div>
        </div>
      </div>
    </section>

    <!-- Paywall + onboarding -->
    <section class="row half">
      <div class="panel">
        <div class="ph"><h3>Paywall by placement</h3><span>Superwall · 30 days</span></div>
        <table v-if="placements.length" class="tbl">
          <thead><tr><th>Placement</th><th>Views</th><th>Trials</th><th>Bought</th><th>Conv.</th></tr></thead>
          <tbody>
            <tr v-for="p in placements" :key="p.placement">
              <td class="pl">{{ placementName(p.placement) }}</td>
              <td>{{ fmt(p.views) }}</td>
              <td>{{ fmt(p.trials) }}</td>
              <td>{{ fmt(p.purchases) }}</td>
              <td class="conv"><span class="bar"><i :style="{ width: Math.min(100, conv(p) * 10) + '%' }"></i></span>{{ conv(p).toFixed(1) }}%</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="empty">{{ loading ? 'Loading…' : (swError ? 'Superwall: ' + swError : 'No paywall views in the last 30 days.') }}</p>
      </div>

      <div class="panel">
        <div class="ph"><h3>Onboarding, step by step</h3><span>PostHog · 30 days</span></div>
        <div v-if="steps.length" class="funnel">
          <div v-for="s in steps" :key="s.step" class="fs">
            <span class="fs-l">{{ s.label }}</span>
            <span class="tr"><i :style="{ width: s.pct + '%' }"></i></span>
            <b>{{ fmt(s.people) }}</b>
          </div>
        </div>
        <p v-else class="empty">{{ phNote }}</p>
      </div>
    </section>

    <!-- Today + invites -->
    <section class="row half">
      <div class="panel">
        <div class="ph"><h3>Today in the app</h3><span>Since midnight</span></div>
        <div class="mini">
          <div><b>{{ fmt(todayStats.lessons) }}</b><span>Lessons done</span></div>
          <div><b>{{ fmt(todayStats.reviews) }}</b><span>Reviews done</span></div>
          <div><b>{{ fmt(todayStats.signups) }}</b><span>New sign-ups</span></div>
          <div><b class="accent">{{ fmt(todayStats.new_pro) }}</b><span>New Pro</span></div>
          <div><b>{{ pct(ph?.retention?.d1, ph?.retention?.cohort) }}</b><span>Back on day 1</span></div>
          <div><b>{{ pct(ph?.retention?.d7, ph?.retention?.cohort) }}</b><span>Back on day 7</span></div>
        </div>
      </div>

      <div class="panel">
        <div class="ph"><h3>Invites</h3><router-link to="/d/downloads" class="ph-link">Open invites</router-link></div>
        <div v-if="inviteSteps.length" class="funnel">
          <div v-for="s in inviteSteps" :key="s.label" class="fs">
            <span class="fs-l">{{ s.label }}</span>
            <span class="tr"><i :style="{ width: s.pct + '%' }"></i></span>
            <b>{{ fmt(s.value) }}</b>
          </div>
        </div>
        <p v-else class="empty">{{ loading ? 'Loading…' : 'No invite clicks in the last 30 days.' }}</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { cachedFetch } from '../../lib/apiCache'
import Sparkline from '../../components/charts/Sparkline.vue'
import LineChart from '../../components/charts/LineChart.vue'

const loading = ref(true)
const loadError = ref('')
const stats = ref<any>({})
const warnings = ref<any[]>([])
const ns = ref<{ dau?: number; wau?: number; mau?: number; stickiness?: number }>({})
const todayStats = ref<{ lessons?: number; reviews?: number; signups?: number; new_pro?: number }>({})
const dauMau = ref<any[]>([])
const sw = ref<any>(null)
const paywalls = ref<any>(null)
const swError = ref<string | null>(null)
const ph = ref<any>(null)
const inv = ref<any>(null)

const n0 = (v: any) => Number(v) || 0
const fmt = (v: any) => (v == null ? '—' : n0(v).toLocaleString('en-US'))
const usd = (cents: number) => `$${(n0(cents) / 100).toFixed(2).replace(/\.00$/, '')}`
const pct = (a?: number, b?: number) => (b ? `${Math.round((n0(a) / b) * 100)}%` : '—')
const conv = (p: any) => (p.views ? ((n0(p.trials) + n0(p.purchases)) / p.views) * 100 : 0)

const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

const phDaily = computed(() => (ph.value?.daily ?? []) as any[])

const kpis = computed(() => {
  const t = sw.value
  return [
    { label: 'Active today', value: fmt(ns.value.dau), side: ns.value.wau != null ? `${fmt(ns.value.wau)} this week` : '', accent: false, spark: dauMau.value.map((d) => n0(d.dau)) },
    { label: 'Sign-ups · 7d', value: fmt(stats.value.users_week), side: todayStats.value.signups != null ? `${fmt(todayStats.value.signups)} today` : '', accent: false, spark: phDaily.value.map((r) => n0(r.installs)) },
    { label: 'Active trials', value: fmt(t?.active_trials), side: t?.trials_week != null ? `${fmt(t.trials_week)} new this week` : '', accent: false, spark: [] as number[] },
    { label: 'Paying', value: t ? fmt(n0(t.paying_monthly) + n0(t.paying_yearly)) : '—', side: t ? `${fmt(t.paying_yearly)} yearly` : '', accent: false, spark: [] as number[] },
    { label: 'Revenue · 7d', value: t ? `$${n0(t.revenue_week).toFixed(0)}` : '—', side: '', accent: true, spark: [] as number[] },
  ]
})

const dauMauSeries = computed(() => [
  { name: 'MAU', color: '#9AA0B8', points: dauMau.value.map((d, i) => ({ x: i, y: n0(d.mau) })) },
  { name: 'DAU', color: '#264794', points: dauMau.value.map((d, i) => ({ x: i, y: n0(d.dau) })) },
])
const dauMauMax = computed(() => Math.max(1, ...dauMau.value.map((d) => n0(d.mau))))
function fmtDay(iso: string): string {
  if (!iso) return ''
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}
const dauMauXLabels = computed(() => {
  const n = dauMau.value.length
  return n < 2 ? [] : [fmtDay(dauMau.value[0]?.day), fmtDay(dauMau.value[n - 1]?.day)]
})

// Partners still owed money, summed per code.
const owed = computed(() => {
  const byCode = new Map<string, { name: string; balance: number }>()
  for (const m of (inv.value?.partnerMoney ?? []) as any[]) {
    const p = byCode.get(m.partner_code) ?? { name: m.creator_name || m.partner_code, balance: 0 }
    p.balance += n0(m.balance_cents)
    byCode.set(m.partner_code, p)
  }
  return [...byCode.values()].filter((p) => p.balance > 0).sort((a, b) => b.balance - a.balance)
})

const needs = computed(() => {
  const out: { text: string; where: string; tone: string; to?: string }[] = []
  for (const p of owed.value) out.push({ text: `${p.name} is owed ${usd(p.balance)}`, where: 'Partners', tone: 'lapis', to: '/d/creators' })
  if (swError.value) {
    out.push({
      text: /all.?project/i.test(swError.value) ? 'Superwall key needs All projects access' : `Superwall: ${swError.value}`,
      where: 'Superwall', tone: 'red',
    })
  }
  if (!loading.value && !ph.value) out.push({ text: "PostHog read key and project id aren't set", where: 'Vercel', tone: 'mute' })
  if (warnings.value.length) out.push({ text: `${warnings.value.length} content item${warnings.value.length === 1 ? '' : 's'} need a look`, where: 'Health', tone: 'mute', to: '/d/health' })
  return out
})

const placementName = (k: string) => String(k || '').replace(/_/g, ' ')
const placements = computed(() =>
  ((paywalls.value?.placements ?? []) as any[]).filter((p) => n0(p.views) > 0).sort((a, b) => n0(b.views) - n0(a.views)).slice(0, 6),
)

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

const inviteSteps = computed(() => {
  const f = inv.value?.funnel
  if (!f) return []
  const list = [
    { label: 'Store clicks', value: f.storeClicks },
    { label: 'Claimed', value: f.claimed },
    { label: 'First lesson', value: f.firstLesson },
    { label: 'Trial', value: f.trials },
    { label: 'Paying', value: f.paying },
  ]
  if (!list.some((s) => n0(s.value) > 0)) return []
  const top = Math.max(1, ...list.map((s) => n0(s.value)))
  return list.map((s) => ({ ...s, pct: Math.round((n0(s.value) / top) * 100) }))
})

const phNote = computed(() => (loading.value ? 'Loading…' : 'Shows once the PostHog read key and project id are set in Vercel.'))

async function loadAll() {
  loading.value = true
  loadError.value = ''
  const [main, ret, ins, dl] = await Promise.allSettled([
    cachedFetch('/api/dashboard'),
    cachedFetch('/api/dashboard?view=retention'),
    cachedFetch('/api/dashboard?view=insights'),
    fetch('/api/downloads/stats'),
  ])
  try {
    if (main.status === 'fulfilled' && main.value.ok) {
      const d = await main.value.json()
      stats.value = d.stats || {}
      warnings.value = d.warnings || []
      ns.value = { dau: d.dau, wau: d.wau, mau: d.mau, stickiness: d.stickiness }
      todayStats.value = d.today || {}
    } else if (main.status === 'fulfilled') {
      const body = await main.value.json().catch(() => ({}))
      loadError.value = body?.error ? String(body.error) : `Server returned ${main.value.status}.`
    } else {
      loadError.value = 'Network error.'
    }
  } catch (e: any) {
    loadError.value = e?.message ? String(e.message) : 'Network error.'
  }
  try { if (ret.status === 'fulfilled' && ret.value.ok) dauMau.value = (await ret.value.json()).dau_mau || [] } catch { /* chart stays empty */ }
  try {
    if (ins.status === 'fulfilled' && ins.value.ok) {
      const d = await ins.value.json()
      sw.value = d.superwall
      paywalls.value = d.paywalls
      swError.value = d.superwall_error
      ph.value = d.posthog
    }
  } catch { /* panels say so */ }
  try { if (dl.status === 'fulfilled' && dl.value.ok) inv.value = (await dl.value.json()).invites ?? null } catch { /* panel says so */ }
  loading.value = false
}

onMounted(loadAll)
</script>

<style scoped>
.wb { font-family: var(--sans); color: var(--text); }
.top-date { font-size: 12.5px; color: var(--text-3); }

.err-banner { display: flex; align-items: center; gap: 10px; border: 1px solid var(--line); background: var(--surface); border-radius: 12px; padding: 10px 14px; margin-bottom: 16px; font-size: 13px; color: var(--text-2); }
.err-msg { flex: 1; min-width: 0; }
.err-retry { font-family: var(--sans); font-size: 12.5px; font-weight: 600; color: #EFEAE1; background: var(--text); border: 0; border-radius: 999px; padding: 5px 12px; cursor: pointer; }

.kpis { display: grid; grid-template-columns: repeat(5, 1fr); border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
.kpi { padding: 16px 18px 12px; min-width: 0; }
.kpi + .kpi { border-left: 1px solid var(--line); }
.kpi-l { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--text-3); white-space: nowrap; }
.kpi-side { font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; }
.kpi-n { font-size: 26px; font-weight: 600; letter-spacing: -0.6px; margin: 6px 0; font-variant-numeric: tabular-nums; line-height: 1.1; }
.kpi-spark { height: 28px; }
.kpi-spark :deep(svg) { display: block; width: 100%; height: 28px; }
.accent { color: var(--gold); }
.sk { display: inline-block; width: 64px; height: 24px; border-radius: 5px; background: var(--raised); animation: pulse 1.5s ease-in-out infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }

.row { display: grid; gap: 16px; margin-top: 16px; }
.row.two { grid-template-columns: 1.7fr 1fr; }
.row.half { grid-template-columns: 1fr 1fr; }
.panel { border: 1px solid var(--line); border-radius: 12px; background: var(--surface); min-width: 0; overflow: hidden; }
.ph { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 13px 16px; border-bottom: 1px solid rgba(22,34,70,0.07); }
.ph h3 { font-family: var(--sans); font-size: 13.5px; font-weight: 600; margin: 0; }
.ph span { font-size: 12px; color: var(--text-3); }
.ph-link { font-size: 12px; font-weight: 600; color: var(--gold); text-decoration: none; }
.ph-link:hover { text-decoration: underline; }
.empty { font-size: 13px; color: var(--text-3); padding: 16px; margin: 0; }

.chart { padding: 12px 16px 4px; }
.chart :deep(svg) { width: 100%; height: auto; display: block; }
.legend { display: flex; gap: 14px; font-size: 12px; color: var(--text-2); padding: 0 16px 14px; }
.legend i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
.legend-r { margin-left: auto; color: var(--text-3); }

.list .it { display: flex; align-items: center; gap: 10px; padding: 11px 16px; font-size: 13px; color: var(--text); text-decoration: none; }
.list .it + .it { border-top: 1px solid rgba(22,34,70,0.07); }
.list a.it:hover { background: rgba(22,34,70,0.035); }
.it-t { min-width: 0; flex: 1; }
.it-s { font-size: 12px; color: var(--text-3); flex: none; }
.it.muted { color: var(--text-3); }
.ind { width: 8px; height: 8px; border-radius: 4px; flex: none; }
.ind.lapis { background: #264794; }
.ind.red { background: #B3261E; }
.ind.green { background: #2F7A4B; }
.ind.mute { background: #6B7290; }

.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th { font-size: 11.5px; font-weight: 500; color: var(--text-3); text-align: right; padding: 9px 16px; border-bottom: 1px solid rgba(22,34,70,0.07); }
.tbl td { padding: 10px 16px; text-align: right; border-bottom: 1px solid rgba(22,34,70,0.07); font-variant-numeric: tabular-nums; }
.tbl th:first-child, .tbl td:first-child { text-align: left; }
.tbl tr:last-child td { border-bottom: 0; }
.pl { text-transform: capitalize; }
.conv { white-space: nowrap; }
.bar { display: inline-block; vertical-align: middle; width: 80px; height: 6px; border-radius: 3px; background: var(--raised); overflow: hidden; margin-right: 8px; }
.bar i { display: block; height: 100%; background: var(--gold); }

.funnel { padding: 8px 16px 14px; }
.fs { display: grid; grid-template-columns: 110px 1fr 64px; gap: 10px; align-items: center; padding: 6px 0; font-size: 12.5px; color: var(--text-2); }
.fs-l { text-transform: capitalize; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fs .tr { height: 18px; background: var(--raised); border-radius: 4px; overflow: hidden; }
.fs .tr i { display: block; height: 100%; background: rgba(38,71,148,.75); border-radius: 4px; transition: width .25s ease-out; }
.fs b { font-weight: 600; color: var(--text); text-align: right; font-variant-numeric: tabular-nums; }

.mini { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: rgba(22,34,70,0.07); }
.mini > div { background: var(--surface); padding: 14px 16px; display: flex; flex-direction: column; gap: 3px; }
.mini b { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
.mini span { font-size: 12px; color: var(--text-3); }

@media (max-width: 1100px) {
  .kpis { grid-template-columns: repeat(3, 1fr); }
  .kpi:nth-child(4) { border-left: 0; }
  .kpi:nth-child(n + 4) { border-top: 1px solid var(--line); }
  .row.two, .row.half { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .kpis { grid-template-columns: 1fr 1fr; }
  .kpi { border-left: 0 !important; border-top: 1px solid var(--line); }
  .kpi:nth-child(-n + 2) { border-top: 0; }
  .kpi:nth-child(even) { border-left: 1px solid var(--line) !important; }
}
</style>
