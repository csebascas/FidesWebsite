<script setup lang="ts">
import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'
import '@fontsource-variable/dm-sans/opsz.css'
import { onBeforeUnmount, onMounted } from 'vue'
import { RouterLink } from 'vue-router'

withDefaults(defineProps<{ cta?: boolean }>(), { cta: true })
let prevBody = ''
let prevHtml = ''
onMounted(() => {
  prevBody = document.body.style.background
  prevHtml = document.documentElement.style.background
  document.body.style.background = '#E3E1D9'
  document.documentElement.style.background = '#E3E1D9'
})
onBeforeUnmount(() => {
  document.body.style.background = prevBody
  document.documentElement.style.background = prevHtml
})
</script>

<template>
  <div class="paper">
    <header class="p-nav">
      <RouterLink to="/" class="p-mark" aria-label="Fides home">
        <svg viewBox="140 112 232 290" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"><path d="M254.5 384V127h4a67 58 0 0 1 67 58" /><path d="M155 212l199 86" /><path d="M155 298l199-86" /></g></svg>
        <span>Fides</span>
      </RouterLink>
      <RouterLink v-if="cta" to="/download" class="p-pill">Get the app</RouterLink>
    </header>
    <main class="p-main"><slot /></main>
    <footer class="p-foot">
      <span>&copy; 2026 Fides Studios LLC</span>
      <nav aria-label="Footer">
        <RouterLink to="/">Home</RouterLink>
        <RouterLink to="/privacy">Privacy</RouterLink>
        <RouterLink to="/terms">Terms</RouterLink>
        <a href="mailto:support@joinfides.com">Contact</a>
      </nav>
    </footer>
  </div>
</template>

<style scoped>
.paper {
  --paper: #E3E1D9;
  --ink: #162246;
  --ink-2: #3A4468;
  --lapis: #264794;
  --cream: #EFEAE1;
  --hair: rgba(22, 34, 70, 0.14);
  --serif: 'Newsreader Variable', Georgia, serif;
  --sans: 'DM Sans Variable', system-ui, sans-serif;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  font-optical-sizing: auto;
  -webkit-font-smoothing: antialiased;
}
.paper :deep(a) { color: inherit; }
.p-nav {
  position: sticky; top: 0; z-index: 50;
  display: flex; align-items: center; justify-content: space-between;
  padding: 18px clamp(20px, 4vw, 48px);
  background: rgba(227, 225, 217, 0.82);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
}
.p-mark { display: inline-flex; align-items: center; gap: 9px; font-family: var(--serif); font-size: 22px; letter-spacing: -0.01em; text-decoration: none; }
.p-mark svg { width: 19px; height: 24px; transform: translateY(-1px); }
.p-pill {
  font-size: 14px; font-weight: 500; text-decoration: none;
  padding: 9px 16px; border-radius: 999px; background: var(--ink); color: var(--cream) !important;
  transition: background-color 0.2s;
}
.p-pill:hover { background: var(--lapis); }
.p-pill:focus-visible, .p-mark:focus-visible, .p-foot a:focus-visible { outline: 2px solid var(--lapis); outline-offset: 3px; border-radius: 6px; }
.p-main { flex: 1; }
.p-foot {
  display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;
  padding: 28px clamp(20px, 4vw, 48px) 36px;
  border-top: 1px solid var(--hair);
  font-size: 13px; color: var(--ink-2);
}
.p-foot nav { display: flex; gap: 22px; }
.p-foot a { text-decoration: none; }
.p-foot a:hover { color: var(--lapis); }
</style>
