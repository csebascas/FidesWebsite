<script setup lang="ts">
import { onMounted, ref } from 'vue'

// Stops the optional Fides emails (Sunday letter and other notes) for the
// person whose token is in ?t=. The page itself changes nothing until the
// button is pressed, because mail scanners open links on their own.
const FN_URL = 'https://huwcgdlarvmmjurysqar.supabase.co/functions/v1/email-unsubscribe'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const token = ref('')
const state = ref<'ready' | 'sending' | 'done' | 'error' | 'missing'>('ready')

onMounted(() => {
  const robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex'
  document.head.appendChild(robots)

  token.value = new URLSearchParams(window.location.search).get('t') ?? ''
  if (!UUID.test(token.value)) state.value = 'missing'
})

async function stopEmails() {
  state.value = 'sending'
  try {
    // A bare POST with no custom headers needs no CORS preflight.
    const res = await fetch(`${FN_URL}?t=${encodeURIComponent(token.value)}`, { method: 'POST' })
    state.value = res.ok ? 'done' : 'error'
  } catch {
    state.value = 'error'
  }
}
</script>

<template>
  <div class="unsub-page">
    <div class="unsub-card">
      <h1 class="wordmark">Fides</h1>

      <template v-if="state === 'done'">
        <h2 class="title">You're unsubscribed</h2>
        <p class="body">
          You won't get the Sunday letter or other notes. Sign-in codes and account emails still come.
        </p>
        <p class="body small">You can turn them back on in Fides, under Settings &gt; Notifications.</p>
      </template>

      <template v-else-if="state === 'missing'">
        <h2 class="title">This link is incomplete</h2>
        <p class="body">
          Use the Unsubscribe link at the bottom of any Fides email, or turn emails off in Fides, under Settings &gt; Notifications.
        </p>
      </template>

      <template v-else>
        <h2 class="title">Stop Fides emails?</h2>
        <p class="body">
          This turns off the Sunday letter and other notes. Sign-in codes and account emails still come.
        </p>
        <button class="unsub-btn" :disabled="state === 'sending'" @click="stopEmails">
          {{ state === 'sending' ? 'Saving…' : 'Unsubscribe' }}
        </button>
        <p v-if="state === 'error'" class="body small error">
          That didn't go through. Try again, or turn emails off in Fides, under Settings &gt; Notifications.
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.unsub-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--bg);
}

.unsub-card {
  text-align: center;
  max-width: 400px;
  width: 100%;
}

.wordmark {
  font-family: var(--serif);
  font-size: 36px;
  font-weight: 700;
  color: var(--gold);
  margin-bottom: 32px;
}

.title {
  font-family: var(--serif);
  font-size: 26px;
  font-weight: 500;
  color: var(--text);
  margin-bottom: 12px;
}

.body {
  font-size: 16px;
  line-height: 1.5;
  color: var(--text-2);
  margin-bottom: 24px;
}

.small { font-size: 14px; }
.error { margin-top: 16px; margin-bottom: 0; }

.unsub-btn {
  font-family: var(--sans);
  font-size: 16px;
  font-weight: 600;
  padding: 16px 32px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  background: var(--text);
  color: var(--bg);
  width: 100%;
  transition: opacity 0.2s;
}

.unsub-btn:hover { opacity: 0.88; }
.unsub-btn:disabled { opacity: 0.6; cursor: default; }
</style>
