<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PaperShell from '../components/PaperShell.vue'

// Read-only page for one partner, opened from a private link
// (joinfides.com/partner/<token>). Counts and money only.

type Deal = {
  type: string
  upfront_cents: number
  share_pct: number
  share_months: number | null
  per_install_cents: number
  starts_on: string
  ends_on: string | null
}
type Month = {
  month: string
  signups: number
  trials: number
  paying: number
  net_cents: number
  share_cents: number
  upfront_cents: number
  per_install_cents: number
  paid_cents: number
  balance_cents: number
}
type Page = {
  code: string
  name: string
  clicks: number
  signups: number
  trials: number
  paying: number
  deal: Deal | null
  totals: { earned_cents: number; paid_cents: number; balance_cents: number }
  months: Month[]
  payouts: { paid_at: string; amount_cents: number; kind: string }[]
}

const route = useRoute()
const state = ref<'loading' | 'ok' | 'not_found' | 'not_ready' | 'error'>('loading')
const page = ref<Page | null>(null)
const copied = ref(false)

const usd = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2 })
const num = (n: number) => n.toLocaleString('en-US')
const monthLabel = (d: string) =>
  new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const dayLabel = (d: string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const firstName = computed(() => page.value?.name.trim().split(/\s+/)[0] ?? '')
const link = computed(() => (page.value ? `joinfides.com/i/${page.value.code}` : ''))

const dealLine = computed(() => {
  const d = page.value?.deal
  if (!d) return null
  const parts: string[] = []
  if (d.upfront_cents > 0) parts.push(`${usd(d.upfront_cents)} upfront`)
  if (Number(d.share_pct) > 0)
    parts.push(`${Number(d.share_pct)}%${d.share_months ? ` for ${d.share_months} months` : ''}`)
  if (d.per_install_cents > 0) parts.push(`${usd(d.per_install_cents)} per sign-up`)
  return parts.length ? parts.join(' + ') : null
})

const dealNote = computed(() => {
  const d = page.value?.deal
  if (!d) return ''
  const bits: string[] = []
  if (Number(d.share_pct) > 0) {
    bits.push(
      d.share_months
        ? `Your share is of net revenue from people who joined with your code, for ${d.share_months} months from the day each one joined.`
        : 'Your share is of net revenue from people who joined with your code.',
    )
  }
  if (d.ends_on) bits.push(`The deal runs until ${dayLabel(d.ends_on)}.`)
  return bits.join(' ')
})

function shareCell(m: Month) {
  const extra = m.upfront_cents + m.per_install_cents
  if (!extra) return usd(m.share_cents)
  const label = m.upfront_cents ? 'upfront' : 'per sign-up'
  return m.share_cents ? `${usd(m.share_cents)} + ${usd(extra)} ${label}` : `${usd(extra)} ${label}`
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(`https://${link.value}`)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    /* clipboard blocked; the link is on screen to copy by hand */
  }
}

let robots: HTMLMetaElement | null = null
onMounted(async () => {
  robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex, nofollow'
  document.head.appendChild(robots)

  const token = String(route.params.token || '').toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(token)) {
    state.value = 'not_found'
    return
  }
  try {
    const r = await fetch(`/api/partner/${token}`, { cache: 'no-store' })
    if (r.status === 404) state.value = 'not_found'
    else if (r.status === 503) state.value = 'not_ready'
    else if (!r.ok) state.value = 'error'
    else {
      page.value = (await r.json()) as Page
      state.value = 'ok'
    }
  } catch {
    state.value = 'error'
  }
})
onBeforeUnmount(() => robots?.remove())
</script>

<template>
  <PaperShell :cta="false">
    <section class="pp">
      <div v-if="state === 'loading'" class="bar" role="status" aria-label="Loading"><span /></div>

      <div v-else-if="state !== 'ok' || !page" class="empty">
        <h1 v-if="state === 'not_found'">This link doesn't work</h1>
        <h1 v-else-if="state === 'not_ready'">Your page isn't ready yet</h1>
        <h1 v-else>Something went wrong</h1>
        <p v-if="state === 'not_found'">It may have been mistyped or turned off. Ask Fides for a new partner link.</p>
        <p v-else-if="state === 'not_ready'">Your numbers will show here soon.</p>
        <p v-else>Try again in a minute.</p>
      </div>

      <template v-else>
        <div class="hello">
          <div>
            <h1>Hi, {{ firstName }}</h1>
            <p>Your code is <b>{{ page.code }}</b>.</p>
          </div>
          <div class="link">
            <code>{{ link }}</code>
            <button type="button" class="copy" @click="copyLink">{{ copied ? 'Copied' : 'Copy' }}</button>
          </div>
        </div>

        <dl class="stats">
          <div><dt>Store clicks</dt><dd>{{ num(page.clicks) }}</dd></div>
          <div><dt>Sign-ups</dt><dd>{{ num(page.signups) }}</dd></div>
          <div><dt>Trials</dt><dd>{{ num(page.trials) }}</dd></div>
          <div><dt>Paying</dt><dd>{{ num(page.paying) }}</dd></div>
          <div><dt>Owed to you now</dt><dd class="due">{{ usd(Math.max(page.totals.balance_cents, 0)) }}</dd></div>
        </dl>

        <div class="cols">
          <div>
            <h2>By month</h2>
            <div v-if="page.months.length" class="scroll">
              <table>
                <thead>
                  <tr><th>Month</th><th>Sign-ups</th><th>Paying</th><th>Net revenue</th><th>Your share</th><th>Paid</th><th>Balance</th></tr>
                </thead>
                <tbody>
                  <tr v-for="m in page.months" :key="m.month">
                    <td>{{ monthLabel(m.month) }}</td>
                    <td>{{ num(m.signups) }}</td>
                    <td>{{ num(m.paying) }}</td>
                    <td>{{ usd(m.net_cents) }}</td>
                    <td>{{ shareCell(m) }}</td>
                    <td>{{ usd(m.paid_cents) }}</td>
                    <td :class="{ due: m.balance_cents > 0 }">{{ usd(m.balance_cents) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="quiet">Nothing yet. Months show up here once someone joins with your code.</p>
            <p class="note">Net revenue is what Fides receives after Apple's or Google's cut and taxes, and refunds lower it. Store clicks count taps on the App Store and Google Play buttons on your invite page.</p>
          </div>

          <div>
            <h2>Your deal</h2>
            <div class="deal">
              <b>{{ dealLine ?? 'No deal set up yet' }}</b>
              <span v-if="dealNote">{{ dealNote }}</span>
            </div>
            <h2 class="gap">Payouts</h2>
            <template v-if="page.payouts.length">
              <div v-for="p in page.payouts" :key="p.paid_at + p.kind" class="pay">
                <span>{{ dayLabel(p.paid_at) }}</span><span>{{ usd(p.amount_cents) }}</span>
              </div>
            </template>
            <p v-else class="quiet">No payouts yet.</p>
          </div>
        </div>
      </template>
    </section>
  </PaperShell>
</template>

<style scoped>
.pp { max-width: 1040px; margin: 0 auto; padding: clamp(40px, 8vw, 96px) 24px 96px; }
h1 { font-family: var(--serif); font-weight: 400; font-size: clamp(36px, 5vw, 52px); line-height: 1.04; letter-spacing: -0.02em; margin: 0; }
h2 { font-size: 13px; font-weight: 600; color: var(--ink-2); margin: 0 0 10px; }
h2.gap { margin-top: 26px; }
.empty { max-width: 520px; margin: 0 auto; text-align: center; }
.empty p { font-size: 17px; line-height: 1.5; color: var(--ink-2); margin: 16px 0 0; }
.hello { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-end; justify-content: space-between; }
.hello p { margin: 10px 0 0; font-size: 16px; color: var(--ink-2); }
.hello b { color: var(--ink); font-weight: 600; letter-spacing: .02em; }
.link { display: flex; align-items: center; gap: 10px; padding: 7px 7px 7px 16px; border: 1px solid var(--hair); border-radius: 999px; background: rgba(239, 234, 225, 0.55); font-size: 14px; }
.link code { font-family: var(--sans); color: var(--ink); }
.copy { font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; border: 0; border-radius: 999px; padding: 8px 16px; background: var(--ink); color: var(--cream); transition: background-color .2s; }
.copy:hover { background: var(--lapis); }
.copy:focus-visible { outline: 2px solid var(--lapis); outline-offset: 3px; }
.stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); margin: 36px 0 40px; padding: 22px 0; border-top: 1px solid var(--hair); border-bottom: 1px solid var(--hair); }
.stats div { padding: 0 20px; border-left: 1px solid var(--hair); }
.stats div:first-child { padding-left: 0; border-left: 0; }
.stats dt { font-size: 12px; font-weight: 600; color: var(--ink-2); }
.stats dd { margin: 6px 0 0; font-family: var(--serif); font-size: 34px; line-height: 1; font-variant-numeric: tabular-nums; }
.due { color: var(--lapis); }
.cols { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr); gap: 40px; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 14px; font-variant-numeric: tabular-nums; }
th { text-align: right; font-size: 12px; font-weight: 600; color: var(--ink-2); padding: 8px 8px; border-bottom: 1px solid var(--hair); white-space: nowrap; }
td { text-align: right; padding: 11px 8px; border-bottom: 1px solid var(--hair); white-space: nowrap; }
th:first-child, td:first-child { text-align: left; padding-left: 0; }
td.due { font-weight: 600; }
.deal { padding: 18px 20px; border: 1px solid var(--hair); border-radius: 14px; background: rgba(239, 234, 225, 0.55); font-size: 14px; line-height: 1.5; color: var(--ink-2); }
.deal b { display: block; font-family: var(--serif); font-weight: 400; font-size: 22px; line-height: 1.2; color: var(--ink); margin-bottom: 6px; }
.pay { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--hair); font-size: 14px; font-variant-numeric: tabular-nums; }
.quiet { font-size: 14px; color: var(--ink-2); margin: 0; }
.note { margin: 16px 0 0; font-size: 13px; line-height: 1.5; color: var(--ink-2); max-width: 560px; }
.bar { margin: 80px auto; width: 180px; height: 2px; background: var(--hair); overflow: hidden; border-radius: 2px; }
.bar span { display: block; height: 100%; width: 40%; background: var(--lapis); animation: slide 1.1s cubic-bezier(.65,0,.35,1) infinite; }
@keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(260%); } }
@media (prefers-reduced-motion: reduce) { .bar span { animation: none; } }
@media (max-width: 820px) {
  .stats { grid-template-columns: repeat(3, minmax(0, 1fr)); row-gap: 18px; }
  .stats div { border-left: 0; padding: 0 12px 0 0; }
  .cols { grid-template-columns: minmax(0, 1fr); }
}
</style>
