<template>
  <div class="login-page">
        <form class="login-box" :class="{ shake: shaking }" @submit.prevent="handleLogin">
      <h1 class="wordmark"><i class="glyph" aria-hidden="true"></i>Fides</h1>
      <p class="kicker">Admin</p>

      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="email" type="email" autocomplete="email" spellcheck="false" />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" v-model="password" type="password" autocomplete="current-password" />
      </div>

      <p v-if="error" class="error">{{ error }}</p>

      <button type="submit" class="btn-gold" :disabled="loading">
        {{ loading ? 'Signing in…' : 'Sign in' }}
      </button>

      <p class="foot">Access limited to authorized admins.<br>Stays signed in for 30 days on this device.</p>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePaperAdmin } from '../../lib/paperAdmin'

const router = useRouter()
usePaperAdmin()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const shaking = ref(false)

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.value.trim(), password: password.value }),
    })
    if (res.ok) {
      router.push('/d/dashboard')
      return
    }
    const data = await res.json().catch(() => ({}))
    error.value = data.error || 'Invalid credentials'
    shaking.value = true
    setTimeout(() => (shaking.value = false), 320)
  } catch {
    error.value = 'Network error — try again'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
  position: relative;
  overflow: hidden;
}

.login-box {
  width: 340px;
  position: relative;
  padding: 36px 32px 28px;
  background: var(--surface);
  border-radius: 18px;
  box-shadow: inset 0 0 0 1px var(--line), 0 30px 60px -40px rgba(22, 34, 70, 0.35);
  animation: rise 0.2s ease-out;
}

@keyframes rise {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}

.login-box.shake {
  animation: shake 0.3s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-4px); }
  40% { transform: translateX(4px); }
  60% { transform: translateX(-3px); }
  80% { transform: translateX(3px); }
}

.wordmark {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-family: var(--serif);
  font-size: 30px;
  font-weight: 420;
  letter-spacing: -0.01em;
  color: var(--text);
  margin: 0;
}

.glyph {
  display: block;
  width: 21px;
  height: 27px;
  background: currentColor;
  -webkit-mask: url('/brand/fides-mark.png') center / contain no-repeat;
  mask: url('/brand/fides-mark.png') center / contain no-repeat;
}

.kicker {
  font-family: var(--sans);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-2);
  text-align: center;
  margin: 8px 0 28px;
}

.field label {
  display: block;
  font-family: var(--sans);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-2);
  margin-bottom: 7px;
}

.field input {
  width: 100%;
  background: var(--bg);
  border: none;
  outline: none;
  border-radius: 10px;
  padding: 12px 14px;
  font-family: var(--sans);
  font-size: 14.5px;
  color: var(--text);
  margin-bottom: 16px;
  box-shadow: inset 0 0 0 1px var(--line);
  transition: box-shadow 0.15s ease;
}

.field input:focus {
  box-shadow: inset 0 0 0 1.5px var(--gold);
}

.error {
  font-family: var(--sans);
  font-size: 12px;
  color: #B3261E;
  margin: -6px 0 12px;
}

.btn-gold {
  width: 100%;
  height: 48px;
  background: var(--text);
  color: #EFEAE1;
  border: none;
  border-radius: 999px;
  font-family: var(--sans);
  font-size: 15px;
  font-weight: 550;
  cursor: pointer;
  margin-top: 6px;
  transition: transform 0.12s ease, background-color 0.2s ease, opacity 0.15s ease;
}

.btn-gold:hover { background: var(--gold); }
.btn-gold:active { transform: scale(0.97); }
.btn-gold:disabled { opacity: 0.6; cursor: default; }
.btn-gold:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }

.foot {
  font-family: var(--sans);
  font-size: 12px;
  color: var(--text-3);
  text-align: center;
  margin-top: 16px;
  line-height: 1.6;
}
</style>
