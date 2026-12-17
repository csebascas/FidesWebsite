<script setup lang="ts">
import { onMounted, ref } from 'vue'

// Email buttons link here. joinfides.com/open is not a universal link, so it
// always loads this page; the page then opens the app at Today through the
// fides:// scheme, and offers the store if the app isn't installed.
const APP_URL = 'fides://'
const IOS_URL = 'https://apps.apple.com/us/app/fides-catholic-faith/id6761725633'
const ANDROID_URL = 'https://play.google.com/store/apps/details?id=com.liaxo.fides'

const platform = ref<'ios' | 'android' | 'unknown'>('unknown')

function detectPlatform(): 'ios' | 'android' | 'unknown' {
  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(ua) || (/macintosh/.test(ua) && 'ontouchend' in document)) return 'ios'
  if (/android/.test(ua)) return 'android'
  return 'unknown'
}

onMounted(() => {
  platform.value = detectPlatform()
  if (platform.value !== 'unknown') window.location.href = APP_URL
})
</script>

<template>
  <div class="open-page">
    <div class="open-card">
      <h1 class="wordmark">Fides</h1>
      <template v-if="platform !== 'unknown'">
        <a class="btn btn--primary" :href="APP_URL">Open Fides</a>
        <p class="status">Don't have the app yet?</p>
        <a v-if="platform === 'ios'" class="btn btn--secondary" :href="IOS_URL">Get it on the App Store</a>
        <a v-else class="btn btn--secondary" :href="ANDROID_URL">Get it on Google Play</a>
      </template>
      <template v-else>
        <p class="status">Fides lives on your phone. Open this link there, or get the app:</p>
        <div class="buttons">
          <a class="btn btn--primary" :href="IOS_URL">App Store</a>
          <a class="btn btn--secondary" :href="ANDROID_URL">Google Play</a>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.open-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--bg);
}
.open-card {
  text-align: center;
  max-width: 400px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.wordmark {
  font-family: var(--serif);
  font-size: 36px;
  font-weight: 700;
  color: var(--gold);
  margin-bottom: 20px;
}
.status {
  font-size: 15px;
  color: var(--text-2);
  margin-top: 16px;
}
.buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.btn {
  display: block;
  font-family: var(--sans);
  font-size: 16px;
  font-weight: 600;
  padding: 16px 32px;
  border-radius: 8px;
  text-decoration: none;
}
.btn--primary {
  background: var(--gold);
  color: var(--bg);
}
.btn--secondary {
  background: var(--raised);
  color: var(--text);
  border: 1px solid var(--line);
}
</style>
