<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import PaperShell from '../components/PaperShell.vue'

import {
  copyInviteLink,
  inviteLink,
  inviteReferrer,
  iosStoreUrl,
  makeClickId,
  playStoreUrls,
  track,
} from '../lib/inviteTracking'

const route = useRoute()
const code = computed(() => String(route.params.code || '').toUpperCase().trim())

const inviterName = ref<string | null>(null)
const inviterAvatar = ref<string | null>(null)
const serverRewardLine = ref<string | null>(null)
const notFound = ref(false)
const loading = ref(true)

function detectPlatform(): 'ios' | 'android' | 'unknown' {
  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod|macintosh/.test(ua) && 'ontouchend' in document) return 'ios'
  if (/android/.test(ua)) return 'android'
  return 'unknown'
}

const platform = ref<'ios' | 'android' | 'unknown'>('unknown')

// One click id per visit. Reuse the one on the link if it came with one
// (someone forwarded a link that was already opened).
const clickId = (() => {
  const c = new URLSearchParams(window.location.search).get('c')
  return c && /^[0-9A-Za-z_-]{6,40}$/.test(c) ? c : makeClickId()
})()
const iosUrl = computed(() => iosStoreUrl(`inv-${code.value}`))
const play = computed(() => playStoreUrls(inviteReferrer(code.value, clickId)))

function utm() {
  const p = new URLSearchParams(window.location.search)
  return {
    utm_source: p.get('utm_source'),
    utm_medium: p.get('utm_medium'),
    utm_campaign: p.get('utm_campaign'),
  }
}

function trackStoreClick(where: 'ios' | 'android' | 'unknown') {
  if (notFound.value) return
  track({
    event: 'store_click',
    platform: where,
    page: 'invite',
    invite_code: code.value,
    click_id: clickId,
    ...utm(),
  })
}

async function loadInviter() {
  // Codes are variable length (friend = 6, creator codes can be longer).
  if (!code.value || code.value.length < 3 || code.value.length > 32) {
    notFound.value = true
    loading.value = false
    return
  }
  try {
    const res = await fetch(`/api/invite/${encodeURIComponent(code.value)}`)
    if (!res.ok) {
      notFound.value = true
    } else {
      const data = await res.json() as {
        inviter_name: string | null
        inviter_avatar_url: string | null
        reward_line?: string
      }
      inviterName.value = data.inviter_name
      inviterAvatar.value = data.inviter_avatar_url
      serverRewardLine.value = data.reward_line ?? null
    }
  } catch {
    notFound.value = true
  } finally {
    loading.value = false
  }
}

async function copyCodeToClipboard() {
  // Deferred deep linking: a Universal Link only opens the app if it's
  // already installed. For a brand-new iPhone user the app reads this link
  // back from the clipboard on first open (InviteHandler in the app repo,
  // only when the clipboard holds a link, so no paste prompt otherwise).
  // Needs the button tap's user-gesture context.
  await copyInviteLink(inviteLink(code.value, clickId))
}

function downloadAndStashCode() {
  // The code reaches the app three ways:
  //   1. Android: the Play referrer (code + click id), read on first open.
  //   2. iPhone: the full invite link on the clipboard, read on first open.
  //   3. Already installed: the Universal Link opens the app with /i/<code>.
  // localStorage keeps it for a return visit to this page.
  try { localStorage.setItem('fides_invite_code', code.value) } catch { /* no-op */ }
  trackStoreClick(platform.value)
  void copyCodeToClipboard()

  if (platform.value === 'ios') {
    window.location.href = iosUrl.value
  } else if (platform.value === 'android') {
    try {
      window.location.href = play.value.intent
    } catch {
      window.location.href = play.value.web
    }
    setTimeout(() => {
      if (!document.hidden) {
        window.location.href = play.value.web
      }
    }, 1500)
  } else {
    // Desktop: open the store's web page.
    window.location.href = iosUrl.value
  }
}

function downloadIOS() { platform.value = detectPlatform() === 'unknown' ? 'unknown' : 'ios'; downloadAndStashCode() }
function downloadAndroid() {
  if (detectPlatform() === 'unknown') {
    // Desktop: intent:// only works on Android, so open the Play web page.
    try { localStorage.setItem('fides_invite_code', code.value) } catch { /* no-op */ }
    trackStoreClick('unknown')
    void copyCodeToClipboard()
    window.location.href = play.value.web
    return
  }
  platform.value = 'android'
  downloadAndStashCode()
}

const headline = computed(() => {
  if (notFound.value) return 'Invite link not found'
  if (!inviterName.value) return 'Join Fides'
  return `${inviterName.value.split(' ')[0]} invited you to Fides`
})

const sub = computed(() => {
  if (notFound.value) return 'The link may be expired or mistyped.'
  return 'Short daily lessons on the Catholic faith, built on Scripture and the Catechism.'
})

const rewardLine = computed(() => {
  if (notFound.value || !inviterName.value) return null
  // Worded on the server from referral_config, so it says what is really granted.
  return serverRewardLine.value
})

onMounted(async () => {
  platform.value = detectPlatform()
  await loadInviter()
  if (!notFound.value) {
    track({
      event: 'invite_page_view',
      platform: platform.value,
      page: 'invite',
      invite_code: code.value,
      click_id: clickId,
      ...utm(),
    })
    autoOpenPlayStore()
  }
})

// Android: the code rides in the Play Store link's referrer, so no tap is
// needed and the page can go straight to the store. Once per visit, so the
// back button returns to this page instead of bouncing to the store again.
// iPhone keeps its one tap: only a tap can copy the invite to the clipboard.
function autoOpenPlayStore() {
  if (platform.value !== 'android') return
  const key = `fides_invite_auto_${code.value}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch { /* storage blocked: still go once */ }
  try { localStorage.setItem('fides_invite_code', code.value) } catch { /* no-op */ }
  trackStoreClick('android')
  // The https link opens the Play Store app and keeps the referrer;
  // intent:// links need a tap in Chrome, so they stay on the button.
  setTimeout(() => { window.location.href = play.value.web }, 700)
}
</script>

<template>
  <PaperShell :cta="false">
    <section class="inv">
      <div v-if="loading" class="bar" role="status" aria-label="Loading"><span /></div>
      <template v-else>
        <div v-if="!notFound" class="who">
          <img v-if="inviterAvatar" :src="inviterAvatar" alt="" />
          <span v-else>{{ (inviterName?.charAt(0) ?? 'F').toUpperCase() }}</span>
        </div>
        <h1>{{ headline }}</h1>
        <p class="sub">{{ sub }}</p>
        <div v-if="!notFound" class="buttons">
          <button type="button" class="btn btn--ink" @click="downloadIOS">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" /></svg>
            <span><small>Download on the</small>App Store</span>
          </button>
          <button type="button" class="btn btn--line" @click="downloadAndroid">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.6 1.8a1 1 0 0 0-.6.9v18.6a1 1 0 0 0 .6.9l10.2-10.2L3.6 1.8zm11.6 8.8L5.6.9l11.8 6.8-2.2 2.9zm0 2.8l2.2 2.9L5.6 23.1l9.6-9.7zm4.3-4.5 2.9 1.7a1.3 1.3 0 0 1 0 2.2l-2.9 1.7-2.5-2.8 2.5-2.8z" /></svg>
            <span><small>Get it on</small>Google Play</span>
          </button>
        </div>
        <p v-if="rewardLine" class="reward">{{ rewardLine }}</p>
        <RouterLink v-if="notFound" to="/" class="home">Go to the Fides home page</RouterLink>
      </template>
    </section>
  </PaperShell>
</template>

<style scoped>
.inv { max-width: 620px; margin: 0 auto; padding: clamp(48px, 10vw, 120px) 24px 96px; text-align: center; }
.who { width: 76px; height: 76px; margin: 0 auto 28px; border-radius: 50%; overflow: hidden; display: grid; place-items: center; background: var(--ink); color: var(--cream); font-family: var(--serif); font-size: 32px; box-shadow: 0 0 0 6px var(--paper), 0 0 0 7px var(--hair); }
.who img { width: 100%; height: 100%; object-fit: cover; }
h1 { font-family: var(--serif); font-weight: 400; font-size: clamp(38px, 6vw, 60px); line-height: 1.02; letter-spacing: -0.02em; margin: 0; text-wrap: balance; }
.sub { font-size: 18px; line-height: 1.5; color: var(--ink-2); margin: 20px auto 0; max-width: 440px; text-wrap: pretty; }
.buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 32px; }
.btn {
  display: inline-flex; align-items: center; gap: 12px; cursor: pointer; font: inherit;
  padding: 12px 22px 12px 18px; border-radius: 999px; min-width: 196px; border: 1px solid transparent;
  font-size: 17px; font-weight: 500; line-height: 1.1; text-align: left;
  transition: background-color .2s, color .2s, transform .2s;
}
.btn small { display: block; font-size: 11px; font-weight: 400; opacity: .72; margin-bottom: 2px; }
.btn--ink { background: var(--ink); color: var(--cream); }
.btn--ink:hover { background: var(--lapis); }
.btn--line { background: transparent; border-color: var(--ink); color: var(--ink); }
.btn--line:hover { background: var(--ink); color: var(--cream); }
.btn:active { transform: scale(.98); }
.btn:focus-visible, .home:focus-visible { outline: 2px solid var(--lapis); outline-offset: 3px; }
.reward { margin: 30px auto 0; max-width: 420px; padding: 16px 20px; border: 1px solid var(--hair); border-radius: 14px; font-size: 15px; line-height: 1.5; color: var(--ink-2); background: rgba(239, 234, 225, 0.55); }
.home { display: inline-block; margin-top: 28px; color: var(--lapis); text-underline-offset: 3px; }
.bar { margin: 80px auto; width: 180px; height: 2px; background: var(--hair); overflow: hidden; border-radius: 2px; }
.bar span { display: block; height: 100%; width: 40%; background: var(--lapis); animation: slide 1.1s cubic-bezier(.65,0,.35,1) infinite; }
@keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(260%); } }
@media (prefers-reduced-motion: reduce) { .bar span { animation: none; } }
</style>
