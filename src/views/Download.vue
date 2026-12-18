<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PaperShell from '../components/PaperShell.vue'
import { iosStoreUrl, playStoreUrls } from '../lib/inviteTracking'

const art = '/art/'

// iOS: https:// link on iOS Safari auto-opens the native App Store app
// ct tags the App Store visit with where it came from (shows in App Store
// Connect once VITE_APPSTORE_PT is set). Play gets the same as its referrer.
const SOURCE = (() => {
  const p = new URLSearchParams(window.location.search)
  const s = (p.get('utm_source') || p.get('ref') || 'web').replace(/[^0-9A-Za-z_-]/g, '').slice(0, 32)
  return s || 'web'
})()
const IOS_URL = iosStoreUrl(`dl-${SOURCE}`)
// Android: intent:// opens the native Play Store app directly from Chrome.
// Chrome blocks market:// from web pages, so intent:// is required.
// S.browser_fallback_url handles devices without Google Play (Huawei, etc.)
const PLAY = playStoreUrls(`utm_source=${SOURCE}&utm_medium=download_page`)
const ANDROID_INTENT = PLAY.intent
const ANDROID_FALLBACK = PLAY.web

const detected = ref<'ios' | 'android' | 'unknown'>('unknown')
const redirecting = ref(true)
let tracked = false

function detectPlatform(): 'ios' | 'android' | 'unknown' {
  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod|macintosh/.test(ua) && 'ontouchend' in document) return 'ios'
  if (/android/.test(ua)) return 'android'
  return 'unknown'
}

function getUtmParams() {
  const params = new URLSearchParams(window.location.search)
  return {
    referrer: document.referrer || params.get('ref') || null,
    utm_source: params.get('utm_source') || params.get('ref') || null,
    utm_medium: params.get('utm_medium') || null,
    utm_campaign: params.get('utm_campaign') || null,
  }
}

function trackClick(platform: 'ios' | 'android' | 'unknown') {
  if (tracked) return
  tracked = true

  const utm = getUtmParams()
  // Use sendBeacon so the request survives page navigation
  const payload = JSON.stringify({ event: 'store_click', page: 'download', platform, ...utm })
  if (navigator.sendBeacon) {
    const blob = new Blob([payload], { type: 'application/json' })
    navigator.sendBeacon('/api/downloads/track', blob)
  } else {
    fetch('/api/downloads/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {})
  }
}

function openStore(platform: 'ios' | 'android') {
  if (platform === 'ios') {
    window.location.href = IOS_URL
  } else {
    // Try intent:// for native Play Store. If the browser doesn't support
    // intent:// (e.g. Firefox, Samsung Internet), fall back to https://.
    try {
      window.location.href = ANDROID_INTENT
    } catch {
      window.location.href = ANDROID_FALLBACK
    }
    // Safety net: if intent:// doesn't navigate away within 1.5s, go to web
    setTimeout(() => {
      if (!document.hidden) {
        window.location.href = ANDROID_FALLBACK
      }
    }, 1500)
  }
}

function redirect(platform: 'ios' | 'android' | 'unknown') {
  if (platform === 'ios' || platform === 'android') {
    trackClick(platform)
    openStore(platform)
    // If the store didn't open (in-app browsers can block it), show the buttons.
    window.setTimeout(() => { redirecting.value = false }, 2500)
  } else {
    // Desktop/unknown — don't track, just show platform picker
    redirecting.value = false
  }
}

onMounted(() => {
  detected.value = detectPlatform()
  redirect(detected.value)
})

function manualDownload(platform: 'ios' | 'android') {
  tracked = false // allow tracking for manual selection after fallback
  if (detected.value === 'unknown') {
    // Desktop: open the store's web page (intent:// only works on Android).
    trackClick(platform)
    window.location.href = platform === 'ios' ? IOS_URL : ANDROID_FALLBACK
    return
  }
  redirect(platform)
}
</script>

<template>
  <PaperShell :cta="false">
    <section class="dl">
      <div class="dl-copy">
        <p class="label">Fides for iPhone and Android</p>
        <h1>Know what you believe, <em>and why.</em></h1>
        <template v-if="redirecting">
          <p class="sub" role="status">Opening your app store…</p>
          <div class="bar" aria-hidden="true"><span /></div>
        </template>
        <template v-else>
          <p class="sub">Free to download.</p>
          <div class="buttons">
            <a :href="IOS_URL" class="btn btn--ink" @click.prevent="manualDownload('ios')">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" /></svg>
              <span><small>Download on the</small>App Store</span>
            </a>
            <a :href="ANDROID_FALLBACK" class="btn btn--line" @click.prevent="manualDownload('android')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.6 1.8a1 1 0 0 0-.6.9v18.6a1 1 0 0 0 .6.9l10.2-10.2L3.6 1.8zm11.6 8.8L5.6.9l11.8 6.8-2.2 2.9zm0 2.8l2.2 2.9L5.6 23.1l9.6-9.7zm4.3-4.5 2.9 1.7a1.3 1.3 0 0 1 0 2.2l-2.9 1.7-2.5-2.8 2.5-2.8z" /></svg>
              <span><small>Get it on</small>Google Play</span>
            </a>
          </div>
          <p v-if="detected === 'unknown'" class="small">On your phone, joinfides.com/download opens the right store.</p>
        </template>
      </div>
      <figure class="dl-art" aria-hidden="true">
        <img :src="art + 'hands-duo-1080.webp'" :srcset="`${art}hands-duo-800.webp 800w, ${art}hands-duo-1080.webp 1080w`" sizes="(min-width: 900px) 46vw, 92vw" alt="" decoding="async" />
        <img class="colour" :src="art + 'hands-1080.webp'" :srcset="`${art}hands-800.webp 800w, ${art}hands-1080.webp 1080w`" sizes="(min-width: 900px) 46vw, 92vw" alt="" decoding="async" />
      </figure>
    </section>
  </PaperShell>
</template>

<style scoped>
.dl {
  max-width: 1180px; margin: 0 auto;
  min-height: calc(100dvh - 160px);
  display: grid; grid-template-columns: 1fr 1.05fr; gap: clamp(32px, 6vw, 88px); align-items: center;
  padding: clamp(24px, 5vw, 64px) clamp(20px, 4vw, 48px) 72px;
}
.label { font-size: 13px; letter-spacing: 0.02em; color: var(--ink-2); margin: 0 0 18px; }
h1 { font-family: var(--serif); font-weight: 400; font-size: clamp(44px, 6.4vw, 84px); line-height: 0.98; letter-spacing: -0.025em; margin: 0; }
h1 em { font-style: italic; color: var(--lapis); }
.sub { font-size: 18px; line-height: 1.5; color: var(--ink-2); margin: 26px 0 0; }
.bar { margin-top: 20px; width: 180px; height: 2px; background: var(--hair); overflow: hidden; border-radius: 2px; }
.bar span { display: block; height: 100%; width: 40%; background: var(--lapis); animation: slide 1.1s cubic-bezier(.65,0,.35,1) infinite; }
@keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(260%); } }
.buttons { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 26px; }
.btn {
  display: inline-flex; align-items: center; gap: 12px; text-decoration: none;
  padding: 12px 22px 12px 18px; border-radius: 999px; min-width: 196px;
  font-size: 17px; font-weight: 500; line-height: 1.1;
  transition: background-color .2s, color .2s, border-color .2s, transform .2s;
}
.btn small { display: block; font-size: 11px; font-weight: 400; opacity: .72; margin-bottom: 2px; }
.btn--ink { background: var(--ink); color: var(--cream) !important; }
.btn--ink:hover { background: var(--lapis); }
.btn--line { border: 1px solid var(--ink); color: var(--ink); }
.btn--line:hover { background: var(--ink); color: var(--cream) !important; }
.btn:active { transform: scale(.98); }
.btn:focus-visible { outline: 2px solid var(--lapis); outline-offset: 3px; }
.small { font-size: 13px; color: var(--ink-2); margin: 22px 0 0; }
.dl-art { position: relative; margin: 0; aspect-ratio: 1080 / 520; border-radius: 4px; overflow: hidden; }
.dl-art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.dl-art .colour { opacity: 0; animation: warm 2.4s 0.6s cubic-bezier(.2,.7,.2,1) forwards; }
@keyframes warm { to { opacity: 1; } }
@media (max-width: 860px) {
  .dl { grid-template-columns: 1fr; min-height: 0; }
  .dl-art { order: -1; }
}
@media (prefers-reduced-motion: reduce) {
  .bar span, .dl-art .colour { animation: none; }
  .dl-art .colour { opacity: 1; }
}
</style>
