import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'
import '@fontsource-variable/dm-sans/opsz.css'
import { onBeforeUnmount, onMounted } from 'vue'

// Admin pages use the paper colors of the new site. The class sits on <html>
// so modals and popovers that mount outside the layout pick it up too.
export function usePaperAdmin() {
  onMounted(() => document.documentElement.classList.add('paper-admin'))
  onBeforeUnmount(() => document.documentElement.classList.remove('paper-admin'))
}
