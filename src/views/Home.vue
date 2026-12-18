<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { RouterLink } from 'vue-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'
import '@fontsource-variable/dm-sans/opsz.css'
import { halftoneMask } from '../lib/halftone'
import { startFresco } from '../lib/frescoGL'

gsap.registerPlugin(ScrollTrigger, SplitText)

const IOS = 'https://apps.apple.com/us/app/fides-catholic-faith/id6761725633'
const ANDROID = 'https://play.google.com/store/apps/details?id=com.liaxo.fides'

// Built by scripts/build-art.mjs (widths must match CROPS there)
const W: Record<string, number[]> = {
  bay: [1200, 2000, 3000, 4256],
  hands: [800, 1080],
  'adam-face': [400, 600],
  'god-face': [400, 600],
  angels: [500, 820],
  ignudo: [700, 1260],
  'sun-god': [480, 720],
  sun: [600, 920],
  'sun-wide': [1000, 2100],
  'sibyl-face': [480, 760],
  sibyl: [700, 1420],
  ceiling: [1000, 1600],
}
const set = (name: string, ext: string, duo = false) =>
  W[name].map((w) => `/art/${name}${duo ? '-duo' : ''}-${w}.${ext} ${w}w`).join(', ')
const fallback = (name: string, duo = false) => `/art/${name}${duo ? '-duo' : ''}-${W[name][W[name].length - 1]}.webp`
const screen = (n: string, ext: string) => `/screens/${n}-520.${ext} 520w, /screens/${n}-1040.${ext} 1040w`

const cards = [
  { img: 'sibyl-face', ar: 1, x: 4, w: 14, y: 8 },
  { img: 'god-face', ar: 600 / 460, x: 80, w: 16, y: 40 },
  { img: 'adam-face', ar: 600 / 520, x: 6, w: 13, y: 82 },
  { img: 'sun-god', ar: 720 / 600, x: 81, w: 14, y: 118 },
  { img: 'angels', ar: 820 / 700, x: 3, w: 15, y: 158 },
  { img: 'sun-wide', ar: 2100 / 1520, x: 79, w: 17, y: 196 },
  { img: 'sibyl', ar: 1420 / 1880, x: 7, w: 11, y: 232 },
]
const lines = [
  { text: 'In 2019, Pew Research found that 69% of U.S. Catholics believe the bread and wine at Mass are only symbols.', note: 'Pew Research Center, 2019' },
  { text: 'The Church teaches that they become the Body and Blood of Christ.', note: 'Catechism of the Catholic Church 1376' },
  { text: 'Fides teaches what the Church teaches, with the sources, a few minutes a day.', note: '' },
]
const steps = [
  { screen: 'visio', title: 'Short lessons, one idea at a time.', body: 'Each lesson takes a few minutes and starts from a real question, like why anything exists at all.' },
  { screen: 'ask', title: 'Ask anything. Get the sources.', body: 'Ask Fides AI about the faith. Each answer lists where it comes from: the Catechism, Scripture, the Church Fathers.' },
  { screen: 'argument', title: 'Follow the argument.', body: 'Lessons walk through arguments like Aquinas’s one step at a time, and take the hard objections seriously.' },
  { screen: 'evidence', title: 'Weigh the evidence.', body: 'Read the sources for yourself, like Paul’s list of witnesses to the Resurrection in 1 Corinthians 15.' },
  { screen: 'history', title: '2,000 years, one story.', body: 'Councils, saints and turning points on one timeline, from the apostles to today.' },
  { screen: 'review', title: 'Learn it for good.', body: 'Short reviews bring back what you learned, so it stays with you.' },
]
const qa = [
  {
    q: 'Is Jesus really present in the Eucharist?',
    a: 'Yes. The Church teaches that the bread and wine become the Body and Blood of Christ, together with his soul and divinity. Jesus said, “Whoever eats my flesh and drinks my blood has eternal life.” Christians were writing the same thing by about the year 110.',
    src: ['Catechism 1374', 'John 6:54', 'St. Ignatius of Antioch, Letter to the Smyrnaeans 7'],
  },
  {
    q: 'Do Catholics worship Mary?',
    a: 'No. Worship belongs to God alone. Catholics honor Mary as the Mother of God and ask her to pray for them. She said it herself: “All generations will call me blessed.”',
    src: ['Catechism 971', 'Luke 1:48'],
  },
  {
    q: 'Why confess to a priest?',
    a: 'Because Jesus gave his apostles the power to forgive sins in his name. After the Resurrection he told them, “Whose sins you forgive are forgiven them.” Bishops and priests carry on that work today.',
    src: ['John 20:22–23', 'Catechism 1461'],
  },
]
const pillars = [
  { name: 'Foundations', img: 'sun-wide' },
  { name: 'Apologetics', img: 'sibyl' },
  { name: 'Church History', img: 'ceiling' },
  { name: 'Scripture', img: 'god-face' },
  { name: 'Science & Faith', img: 'sun-god' },
  { name: 'Moral Theology', img: 'adam-face' },
  { name: 'Sacramental Life', img: 'angels' },
]

const root = ref<HTMLElement>()
const heroMedia = ref<HTMLElement>()
const active = ref(0)
const hoverImg = ref('')
const navDark = ref(false)
const domEl = ref<HTMLElement>()
const qi = ref(0)
const typed = ref('')
const typing = ref(false)
let typeTimer: number | undefined
let stopGL: (() => void) | null = null
function ask(i: number, instant = false) {
  qi.value = i
  clearInterval(typeTimer)
  const words = qa[i].a.split(' ')
  if (instant) { typed.value = qa[i].a; typing.value = false; return }
  let n = 0
  typed.value = ''
  typing.value = true
  typeTimer = window.setInterval(() => {
    n++
    typed.value = words.slice(0, n).join(' ')
    if (n >= words.length) { clearInterval(typeTimer); typing.value = false }
  }, 42)
}
let lenis: Lenis | null = null
let ctx: gsap.Context | null = null
let masks: string[] = []
let ro: ResizeObserver | null = null
let prevBg = ''

async function applyMask(el: HTMLElement | undefined, opts: Parameters<typeof halftoneMask>[2]) {
  if (!el) return
  const r = el.getBoundingClientRect()
  const url = await halftoneMask(r.width, r.height, opts)
  masks.push(url)
  el.style.setProperty('-webkit-mask-image', `url(${url})`)
  el.style.setProperty('mask-image', `url(${url})`)
}
async function refreshMasks() {
  masks.forEach((u) => URL.revokeObjectURL(u))
  masks = []
  const small = window.innerWidth < 760
  await applyMask(domEl.value, { band: small ? 56 : 110, step: small ? 7 : 9 })
}

function tick(time: number) { lenis?.raf(time * 1000) }

onMounted(async () => {
  prevBg = document.body.style.background
  document.documentElement.style.background = '#E3E1D9'
  document.body.style.background = '#E3E1D9'
  const el = root.value!
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce) el.classList.add('rm')

  await refreshMasks()
  let t: number | undefined
  ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(refreshMasks, 200) })
  if (heroMedia.value) ro.observe(heroMedia.value)

  if (reduce) { ask(0, true); return }

  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.9 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)

  ctx = gsap.context(() => {
    const mm = gsap.matchMedia()

    // Intro: wordmark in brackets, the brackets open out to the fresco
    const seen = sessionStorage.getItem('fides-intro') === '1'
    sessionStorage.setItem('fides-intro', '1')
    const heroSplit = SplitText.create('.hero h1', { type: 'lines', mask: 'lines', linesClass: 'ln' })
    const fx = { reveal: 0, spark: 1 }
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } })
    if (!seen) {
      intro
        .from('.loader .br', { scale: 0.6, opacity: 0, duration: 0.9, stagger: 0.04 })
        .from('.loader .word', { yPercent: 110, duration: 1 }, '<0.1')
        .to('.loader .word', { yPercent: -110, duration: 0.7, ease: 'expo.in' }, '+=0.35')
        .add(() => {
          const r = heroMedia.value!.getBoundingClientRect()
          const box = document.querySelector('.loader .frame') as HTMLElement
          const b = box.getBoundingClientRect()
          gsap.to(box, { x: r.left + r.width / 2 - (b.left + b.width / 2), y: r.top + r.height / 2 - (b.top + b.height / 2), width: r.width, height: r.height, duration: 1.1, ease: 'expo.inOut' })
        })
        .to('.loader', { backgroundColor: 'rgba(227,225,217,0)', duration: 0.8, ease: 'power2.inOut' }, '+=0.35')
        .fromTo('.hero .dom', { clipPath: 'inset(18% 18% 18% 18%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut' }, '<-0.1')
        .fromTo(fx, { reveal: 0 }, { reveal: 1, duration: 1.6, ease: 'expo.inOut' }, '<')
        .to('.loader', { autoAlpha: 0, duration: 0.4 }, '-=0.3')
    } else {
      gsap.set('.loader', { autoAlpha: 0 })
      intro.fromTo('.hero .dom', { clipPath: 'inset(8% 8% 8% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.out' })
        .fromTo(fx, { reveal: 0.25 }, { reveal: 1, duration: 1.6, ease: 'expo.out' }, 0)
    }
    intro
      .from(heroSplit.lines, { yPercent: 105, duration: 1.1, stagger: 0.08 }, seen ? 0.1 : '-=0.9')
      .from('.hero .rv', { y: 18, opacity: 0, duration: 0.9, stagger: 0.07 }, '<0.2')
      .from('.nav', { y: -20, opacity: 0, duration: 0.8 }, '<')

    // Hero: from the two hands out to the whole panel, blue to full colour
    const zoom = document.querySelector('.hero .zoom') as HTMLElement
    const AR = 4256 / 2843
    const setupHero = () => {
      const box = heroMedia.value!.getBoundingClientRect()
      const imgW = box.width, imgH = imgW / AR
      const small = window.innerWidth < 900
      const sE = Math.max(1, box.height / imgH)
      const cxE = small ? 0.43 : 0.5
      const s0 = Math.max(sE * 1.2, small ? 3.3 : 3.1)
      const cx = 0.392, cy = 0.472
      const top0 = (box.height - imgH) / 2
      const pos = (s: number, px: number, py: number) => {
        let tx = box.width / 2 - s * px * imgW
        let ty = box.height / 2 - top0 - s * py * imgH
        tx = Math.min(0, Math.max(box.width - s * imgW, tx))
        ty = Math.min(-top0, Math.max(box.height - top0 - s * imgH, ty))
        return { x: tx, y: ty, scale: s }
      }
      return { from: pos(s0, cx, cy), to: pos(sE, cxE, 0.5) }
    }
    let hero = setupHero()
    gsap.set(zoom, { ...hero.from, transformOrigin: '0 0' })
    gsap.timeline({
      scrollTrigger: {
        trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
        onRefreshInit: () => { hero = setupHero() },
      },
    })
      .fromTo(zoom, { x: () => hero.from.x, y: () => hero.from.y, scale: () => hero.from.scale }, { x: () => hero.to.x, y: () => hero.to.y, scale: () => hero.to.scale, ease: 'power1.inOut', duration: 1 }, 0)
      .fromTo('.hero .colour', { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.45 }, 0.3)
      .fromTo(fx, { spark: 1 }, { spark: 0, ease: 'power2.in', duration: 0.42 }, 0)
      .to('.hero .hint', { opacity: 0, duration: 0.1 }, 0)

    // WebGL hero on top of the same numbers; the pictures stay as the fallback
    const colourPic = document.querySelector('.hero .colour') as HTMLElement
    const colourImg = colourPic.querySelector('img') as HTMLImageElement
    startFresco({
      host: heroMedia.value!,
      colourImg,
      small: window.innerWidth < 900,
      label: "Michelangelo's Creation of Adam: the hands of God and Adam, about to touch",
      read: () => ({
        x: gsap.getProperty(zoom, 'x') as number,
        y: gsap.getProperty(zoom, 'y') as number,
        s: gsap.getProperty(zoom, 'scale') as number,
        colour: Number(gsap.getProperty(colourPic, 'opacity')),
        spark: fx.spark,
        reveal: fx.reveal,
      }),
    }).then((stop) => { if (ctx) stopGL = stop; else stop?.() })

    // Ask Fides: type the first answer when the section comes into view
    ScrollTrigger.create({ trigger: '.ask', start: 'top 70%', once: true, onEnter: () => ask(qi.value) })

    // The gap: pinned lines, fresco details drifting past
    const lineEls = gsap.utils.toArray<HTMLElement>('.gap .line')
    const cardEls = gsap.utils.toArray<HTMLElement>('.gap .card')
    const colourEls = cardEls.map((c) => c.querySelector('.colour') as HTMLElement)
    gsap.set(lineEls.slice(1), { opacity: 0, y: 24 })
    const gapTl = gsap.timeline({ scrollTrigger: { trigger: '.gap', start: 'top top', end: 'bottom bottom', scrub: true } })
    lineEls.forEach((l, i) => {
      if (i > 0) gapTl.to(l, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }, i - 0.1)
      if (i < lineEls.length - 1) gapTl.to(l, { opacity: 0, y: -24, duration: 0.18, ease: 'power2.in' }, i + 0.78)
    })
    gapTl.to({}, { duration: 0.4 })
    cardEls.forEach((c, i) => {
      gsap.fromTo(c, { y: '0vh' }, {
        y: `${i % 2 ? -330 : -300}vh`, ease: 'none',
        scrollTrigger: { trigger: '.gap', start: 'top top', end: 'bottom bottom', scrub: true },
      })
    })
    ScrollTrigger.create({
      trigger: '.gap', start: 'top bottom', end: 'bottom top',
      onUpdate: () => {
        const mid = window.innerHeight / 2
        cardEls.forEach((c, i) => {
          const r = c.getBoundingClientRect()
          const d = Math.abs(r.top + r.height / 2 - mid) / mid
          colourEls[i].style.opacity = String(Math.max(0, Math.min(1, 1.6 - d * 1.9)))
        })
      },
    })

    // How it works: sticky phone that changes screen
    gsap.utils.toArray<HTMLElement>('.how .step').forEach((s, i) => {
      ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => { if (self.isActive) active.value = i } })
      gsap.from(s.querySelectorAll('.rv'), { y: 26, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: s, start: 'top 80%' } })
    })

    // Headlines: masked line rvs
    gsap.utils.toArray<HTMLElement>('.split').forEach((h) => {
      const s = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln' })
      gsap.from(s.lines, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: h, start: 'top 85%' } })
    })
    gsap.utils.toArray<HTMLElement>('.pillar').forEach((p) => {
      gsap.from(p, { yPercent: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 92%' } })
    })
    ScrollTrigger.create({ trigger: '.pillars', start: 'top 40px', end: 'bottom 40px', onToggle: (s) => { navDark.value = s.isActive } })

    // Closing hands: slow drift
    gsap.fromTo('.cta .drift', { scale: 1.08, yPercent: 4 }, { scale: 1, yPercent: -4, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } })

    // Pillar picture follows the pointer (desktop only)
    mm.add('(hover: hover) and (min-width: 900px)', () => {
      const f = document.querySelector('.follow') as HTMLElement
      const qx = gsap.quickTo(f, 'x', { duration: 0.6, ease: 'expo.out' })
      const qy = gsap.quickTo(f, 'y', { duration: 0.6, ease: 'expo.out' })
      const move = (e: PointerEvent) => { qx(e.clientX); qy(e.clientY) }
      window.addEventListener('pointermove', move)
      return () => window.removeEventListener('pointermove', move)
    })
  }, el)

  // Fonts change line breaks, so measure again once they load
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
})

onBeforeUnmount(() => {
  clearInterval(typeTimer)
  stopGL?.()
  stopGL = null
  gsap.ticker.remove(tick)
  lenis?.destroy()
  ctx?.revert()
  ro?.disconnect()
  masks.forEach((u) => URL.revokeObjectURL(u))
  document.documentElement.style.background = ''
  document.body.style.background = prevBg
})

function go(e: Event, id: string) {
  const t = document.getElementById(id)
  if (!t) return
  e.preventDefault()
  if (lenis) lenis.scrollTo(t, { offset: 0, duration: 1.6 })
  else t.scrollIntoView()
}
</script>

<template>
  <div ref="root" class="fx">
    <a class="skip" href="#main">Skip to content</a>
    <div class="grain" aria-hidden="true"></div>

    <div class="loader" aria-hidden="true">
      <div class="frame">
        <span class="br tl"></span><span class="br tr"></span><span class="br bl"></span><span class="br brr"></span>
        <span class="word-mask"><span class="word">Fides</span></span>
      </div>
    </div>

    <header class="nav" :class="{ dark: navDark }">
      <RouterLink to="/" class="mark" aria-label="Fides home">
        <svg viewBox="140 112 232 290" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"><path d="M254.5 384V127h4a67 58 0 0 1 67 58" /><path d="M155 212l199 86" /><path d="M155 298l199-86" /></g></svg>
        <span>Fides</span>
      </RouterLink>
      <nav aria-label="Main">
        <a href="#how" class="link" @click="go($event, 'how')">How it works</a>
        <RouterLink to="/download" class="pill pill--ink pill--sm">Get the app</RouterLink>
      </nav>
    </header>

    <main id="main">
      <section class="hero">
        <div class="stage">
          <div class="copy">
            <h1>Know what you believe, <em>and why.</em></h1>
            <p class="lede rv">Short daily lessons built on Scripture and the Catechism. Ask a question and get an answer with its sources.</p>
            <div class="ctas rv">
              <RouterLink to="/download" class="pill pill--ink">Get the app</RouterLink>
              <a href="#how" class="pill pill--line" @click="go($event, 'how')">See how it works</a>
            </div>
          </div>
          <figure class="hero-fig">
            <div ref="heroMedia" class="hero-media">
              <div ref="domEl" class="dom"><div class="zoom">
                <picture>
                  <source type="image/avif" :srcset="set('bay', 'avif', true)" sizes="(min-width: 900px) 170vw, 340vw" />
                  <img :src="fallback('bay', true)" :srcset="set('bay', 'webp', true)" sizes="(min-width: 900px) 170vw, 340vw" alt="Michelangelo's Creation of Adam: the hands of God and Adam, about to touch" fetchpriority="high" decoding="async" />
                </picture>
                <picture class="colour">
                  <source type="image/avif" :srcset="set('bay', 'avif')" sizes="(min-width: 900px) 170vw, 340vw" />
                  <img :src="fallback('bay')" :srcset="set('bay', 'webp')" sizes="(min-width: 900px) 170vw, 340vw" alt="" decoding="async" />
                </picture>
              </div></div>
            </div>
          </figure>
          <p class="hint" aria-hidden="true">Scroll</p>
        </div>
      </section>

      <section class="gap" aria-label="Why Fides">
        <div class="stage">
          <div class="cards" aria-hidden="true">
            <div v-for="(c, i) in cards" :key="i" class="card" :style="{ left: c.x + '%', top: c.y + 'vh', width: c.w + 'vw', aspectRatio: String(c.ar) }">
              <img :src="`/art/${c.img}-duo-${W[c.img][0]}.webp`" :srcset="set(c.img, 'webp', true)" :sizes="`${Math.round(c.w * 2.4)}vw`" alt="" loading="lazy" decoding="async" />
              <img class="colour" :src="`/art/${c.img}-${W[c.img][0]}.webp`" :srcset="set(c.img, 'webp')" :sizes="`${Math.round(c.w * 2.4)}vw`" alt="" loading="lazy" decoding="async" />
            </div>
          </div>
          <div class="lines">
            <div v-for="(l, i) in lines" :key="i" class="line">
              <p>{{ l.text }}</p>
              <small v-if="l.note">{{ l.note }}</small>
            </div>
          </div>
        </div>
      </section>

      <section id="how" class="how">
        <div class="how-head">
          <p class="label">How it works</p>
          <h2 class="split">Short lessons that show their sources.</h2>
        </div>
        <div class="how-grid">
          <div class="phone-col" aria-hidden="true">
            <div class="phone">
              <picture v-for="(s, i) in steps" :key="s.screen" :class="{ on: active === i }">
                <source type="image/avif" :srcset="screen(s.screen, 'avif')" sizes="380px" />
                <img :src="`/screens/${s.screen}-1040.webp`" :srcset="screen(s.screen, 'webp')" sizes="380px" alt="" loading="lazy" decoding="async" />
              </picture>
            </div>
          </div>
          <ol class="steps">
            <li v-for="(s, i) in steps" :key="s.screen" class="step" :class="{ on: active === i }">
              <picture class="step-shot">
                <source type="image/avif" :srcset="screen(s.screen, 'avif')" sizes="84vw" />
                <img :src="`/screens/${s.screen}-1040.webp`" :srcset="screen(s.screen, 'webp')" sizes="84vw" :alt="`Fides app: ${s.title}`" loading="lazy" decoding="async" />
              </picture>
              <span class="num rv">{{ String(i + 1).padStart(2, '0') }}</span>
              <h3 class="rv">{{ s.title }}</h3>
              <p class="rv">{{ s.body }}</p>
            </li>
          </ol>
        </div>
      </section>

      <section class="ask" aria-labelledby="ask-h">
        <div class="ask-head">
          <p class="label">Ask Fides</p>
          <h2 id="ask-h" class="split">Try a question.</h2>
          <p class="ask-sub">Each answer lists its sources, so you can check them.</p>
          <div class="qs" role="group" aria-label="Sample questions">
            <button v-for="(x, i) in qa" :key="i" type="button" class="q" :class="{ on: qi === i }" :aria-pressed="qi === i" @click="ask(i)">{{ x.q }}</button>
          </div>
        </div>
        <div class="answer">
          <div class="a-top"><svg viewBox="140 112 232 290" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"><path d="M254.5 384V127h4a67 58 0 0 1 67 58" /><path d="M155 212l199 86" /><path d="M155 298l199-86" /></g></svg>Fides AI</div>
          <p class="a-q">{{ qa[qi].q }}</p>
          <p class="a-text" aria-hidden="true">{{ typed }}<span v-if="typing" class="caret"></span></p>
          <p class="sr" aria-live="polite">{{ typing ? '' : qa[qi].a }}</p>
          <ul class="srcs" :class="{ show: !typing && typed }" aria-label="Sources">
            <li v-for="s in qa[qi].src" :key="s">{{ s }}</li>
          </ul>
          <p class="ask-note">Sample answers. In the app, you can ask Fides AI your own questions.</p>
        </div>
      </section>

      <section class="pillars" @pointerleave="hoverImg = ''">
        <div class="pillars-head">
          <p class="label">Seven areas of study</p>
          <h2 class="split">Every lesson is grounded in Scripture, the Catechism and the Church Fathers.</h2>
        </div>
        <ul class="plist">
          <li v-for="(p, i) in pillars" :key="p.name" class="pillar" @pointerenter="hoverImg = p.img">
            <span class="pnum">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="pname">{{ p.name }}</span>
          </li>
        </ul>
        <div class="follow" aria-hidden="true">
          <img v-for="p in pillars" :key="p.img" :class="{ on: hoverImg === p.img }" :src="`/art/${p.img}-${W[p.img][0]}.webp`" alt="" loading="lazy" decoding="async" />
        </div>
      </section>

      <section class="cta">
        <h2 class="split">Your faith deserves <em>more than Sunday.</em></h2>
        <div class="cta-media">
          <picture class="drift">
            <source type="image/avif" :srcset="set('hands', 'avif')" sizes="(min-width: 760px) 580px, 100vw" />
            <img :src="fallback('hands')" :srcset="set('hands', 'webp')" sizes="(min-width: 760px) 580px, 100vw" alt="The hands of God and Adam from Michelangelo's Creation of Adam" loading="lazy" decoding="async" />
          </picture>
        </div>
        <p class="cta-sub">Free to download on iPhone and Android.</p>
        <div class="stores">
          <a :href="IOS" class="pill pill--ink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" /></svg>
            App Store
          </a>
          <a :href="ANDROID" class="pill pill--line">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.6 1.8a1 1 0 0 0-.6.9v18.6a1 1 0 0 0 .6.9l10.2-10.2L3.6 1.8zm11.6 8.8L5.6.9l11.8 6.8-2.2 2.9zm0 2.8l2.2 2.9L5.6 23.1l9.6-9.7zm4.3-4.5 2.9 1.7a1.3 1.3 0 0 1 0 2.2l-2.9 1.7-2.5-2.8 2.5-2.8z" /></svg>
            Google Play
          </a>
        </div>
      </section>
    </main>

    <footer class="foot">
      <span>&copy; 2026 Fides Studios LLC</span>
      <nav aria-label="Footer">
        <RouterLink to="/privacy">Privacy</RouterLink>
        <RouterLink to="/terms">Terms</RouterLink>
        <a href="mailto:support@joinfides.com">Contact</a>
      </nav>
    </footer>
  </div>
</template>

<style scoped>
.fx {
  --paper: #E3E1D9;
  --ink: #162246;
  --ink-2: #3A4468;
  --lapis: #264794;
  --cream: #EFEAE1;
  --serif: 'Newsreader Variable', Georgia, serif;
  --sans: 'DM Sans Variable', system-ui, sans-serif;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  font-optical-sizing: auto;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  overflow-x: clip;
}
.fx :deep(.ln) { padding-bottom: 0.06em; }
em { font-style: italic; color: var(--lapis); }
.fx :deep(*) { box-sizing: border-box; }
.fx h1, .fx h2, .fx h3, .fx p, .fx ol, .fx ul, .fx figure { margin: 0; padding: 0; }
.fx a { text-decoration: none; }
.fx a:not(.pill) { color: inherit; }

.skip { position: absolute; left: -999px; top: 8px; z-index: 300; background: var(--ink); color: var(--cream) !important; padding: 10px 16px; border-radius: 999px; }
.skip:focus { left: 12px; }

.grain {
  position: fixed; inset: 0; z-index: 250; pointer-events: none; opacity: 0.08; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .1 0 0 0 0 .1 0 0 0 0 .15 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

/* Loader */
.loader { position: fixed; inset: 0; z-index: 200; background: var(--paper); display: grid; place-items: center; pointer-events: none; }
.frame { position: relative; width: 240px; height: 120px; display: grid; place-items: center; }
.br { position: absolute; width: 18px; height: 18px; border: 0 solid var(--ink); }
.tl { left: 0; top: 0; border-left-width: 1.5px; border-top-width: 1.5px; }
.tr { right: 0; top: 0; border-right-width: 1.5px; border-top-width: 1.5px; }
.bl { left: 0; bottom: 0; border-left-width: 1.5px; border-bottom-width: 1.5px; }
.brr { right: 0; bottom: 0; border-right-width: 1.5px; border-bottom-width: 1.5px; }
.word-mask { overflow: hidden; display: block; }
.word { display: block; font-family: var(--serif); font-size: 48px; font-weight: 360; letter-spacing: -0.02em; }

/* Nav */
.nav {
  position: fixed; top: 0; left: 0; right: 0; z-index: 100; height: 68px; padding: 0 clamp(20px, 3.4vw, 48px);
  display: flex; align-items: center; justify-content: space-between; color: var(--ink); transition: color 0.4s;
}
.nav.dark { color: var(--cream); }
.nav::before { content: ''; position: absolute; inset: 0 0 -22px; z-index: -1; pointer-events: none; transition: opacity 0.4s;
  background: linear-gradient(rgba(227, 225, 217, 0.94) 55%, rgba(227, 225, 217, 0)); }
.nav.dark::before { opacity: 0; }
.mark { display: flex; align-items: center; gap: 10px; font-family: var(--serif); font-size: 22px; font-weight: 420; letter-spacing: -0.01em; }
.mark { gap: 9px; }
.mark svg { width: 19px; height: 24px; flex: none; transform: translateY(-1px); }
.nav nav { display: flex; align-items: center; gap: 22px; }
.link { font-size: 14px; font-weight: 500; opacity: 0.75; transition: opacity 0.2s; }
.link:hover { opacity: 1; }
.nav.dark .pill--ink { background: var(--cream); color: var(--ink); }

/* Buttons */
.pill {
  display: inline-flex; align-items: center; gap: 8px; height: 50px; padding: 0 24px; border-radius: 999px;
  font-size: 15px; font-weight: 550; letter-spacing: -0.005em; white-space: nowrap;
  transition: transform 0.25s cubic-bezier(.2,.8,.2,1), background-color 0.25s, color 0.25s, box-shadow 0.25s;
}
.pill:active { transform: scale(0.97); }
.pill--ink { background: var(--ink); color: var(--cream); }
.pill--ink:hover { background: var(--lapis); }
.pill--line { box-shadow: inset 0 0 0 1px rgba(22, 34, 70, 0.35); color: var(--ink); }
.pill--line:hover { box-shadow: inset 0 0 0 1px var(--ink); }
.pill--sm { height: 40px; padding: 0 18px; font-size: 14px; }
.pill:focus-visible, .link:focus-visible, .mark:focus-visible, .foot a:focus-visible { outline: 2px solid var(--lapis); outline-offset: 3px; }

.label { font-size: 12px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-2); }

/* Hero */
.hero { height: 250vh; position: relative; }
.hero .stage {
  position: sticky; top: 0; height: 100svh; display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
  align-items: center; gap: clamp(28px, 4vw, 72px); padding: 92px clamp(20px, 4.4vw, 72px) 56px;
}
.copy { max-width: 560px; }
.hero h1 {
  margin: 22px 0 24px; font-family: var(--serif); font-weight: 330; font-size: clamp(44px, 5.6vw, 88px);
  line-height: 1.02; letter-spacing: -0.025em; text-wrap: balance;
}
.lede { font-size: clamp(16px, 1.25vw, 19px); line-height: 1.55; color: var(--ink-2); max-width: 440px; }
.ctas { display: flex; gap: 12px; margin-top: 32px; flex-wrap: wrap; }
.hero-fig { justify-self: end; width: 100%; max-width: 900px; }
.hero-media { position: relative; width: 100%; aspect-ratio: 3 / 2; overflow: hidden; }
.dom { position: absolute; inset: 0; overflow: hidden; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }
.hero-media :deep(canvas) { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.hero-media.gl-on .dom { visibility: hidden; }
.zoom { position: absolute; left: 0; top: 50%; width: 100%; aspect-ratio: 4256 / 2843; margin-top: calc(-100% / (4256 / 2843) / 2); will-change: transform; backface-visibility: hidden; }
.zoom picture, .zoom img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.zoom .colour { opacity: 0; }
.hint { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--ink-2); }

/* Ask Fides */
.ask { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr); gap: clamp(32px, 6vw, 110px); align-items: start; padding: 18vh clamp(20px, 4.4vw, 72px) 20vh; }
.ask-head h2 { margin: 18px 0 16px; font-family: var(--serif); font-weight: 330; font-size: clamp(40px, 4.6vw, 72px); line-height: 1.03; letter-spacing: -0.025em; }
.ask-sub { font-size: 17px; line-height: 1.55; color: var(--ink-2); max-width: 380px; }
.qs { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin-top: 34px; }
.q {
  font: inherit; font-size: 16px; text-align: left; color: var(--ink); background: transparent; cursor: pointer;
  border: 1px solid rgba(22, 34, 70, 0.22); border-radius: 999px; padding: 12px 20px;
  transition: background-color 0.25s, color 0.25s, border-color 0.25s;
}
.q:hover { border-color: var(--ink); }
.q.on { background: var(--ink); color: var(--cream); border-color: var(--ink); }
.q:focus-visible { outline: 2px solid var(--lapis); outline-offset: 3px; }
.answer { position: relative; background: var(--cream); border: 1px solid rgba(22, 34, 70, 0.1); border-radius: 28px; padding: clamp(26px, 3vw, 44px); min-height: 440px; box-shadow: 0 30px 60px -40px rgba(22, 34, 70, 0.35); }
.a-top { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; letter-spacing: 0.06em; color: var(--lapis); }
.a-top svg { width: 16px; height: 20px; }
.a-q { margin-top: 26px !important; font-size: 15px; color: var(--ink-2); }
.a-text { margin-top: 14px !important; font-family: var(--serif); font-size: clamp(22px, 1.9vw, 28px); font-weight: 360; line-height: 1.36; letter-spacing: -0.01em; min-height: 6.8em; }
.caret { display: inline-block; width: 2px; height: 0.95em; margin-left: 3px; vertical-align: -0.12em; background: var(--lapis); animation: blink 0.9s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.srcs { list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 22px !important; }
.srcs li { font-size: 13px; color: var(--lapis); background: rgba(38, 71, 148, 0.08); border-radius: 999px; padding: 7px 13px; opacity: 0; transform: translateY(8px); transition: opacity 0.5s, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
.srcs.show li { opacity: 1; transform: none; }
.srcs.show li:nth-child(2) { transition-delay: 0.08s; }
.srcs.show li:nth-child(3) { transition-delay: 0.16s; }
.ask-note { margin-top: 28px !important; font-size: 12px; color: var(--ink-2); opacity: 0.8; }

/* The gap */
.gap { height: 360vh; position: relative; }
.gap .stage { position: sticky; top: 0; height: 100svh; overflow: hidden; }
.cards { position: absolute; left: 0; right: 0; top: 100vh; height: 0; }
.card { position: absolute; will-change: transform; }
.card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.card .colour { opacity: 0; }
.lines { position: absolute; inset: 0; display: grid; place-items: center; padding: 0 24px; pointer-events: none; }
.line { grid-area: 1 / 1; max-width: 760px; text-align: center; }
.line p { font-family: var(--serif); font-weight: 340; font-size: clamp(30px, 3.9vw, 60px); line-height: 1.1; letter-spacing: -0.02em; text-wrap: balance;
}
.line small { display: block; margin-top: 22px; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-2); }

/* How it works */
.how { padding: 18vh clamp(20px, 4.4vw, 72px) 10vh; }
.how-head { max-width: 860px; margin: 0 auto 10vh; text-align: center; }
.how-head h2, .pillars-head h2 { margin-top: 20px; font-family: var(--serif); font-weight: 330; font-size: clamp(34px, 4.2vw, 64px); line-height: 1.06; letter-spacing: -0.022em; text-wrap: balance; }
.how-grid { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(32px, 6vw, 110px); max-width: 1180px; margin: 0 auto; }
.phone-col { position: relative; }
.phone { position: sticky; top: 12vh; width: min(380px, 100%); margin-left: auto; aspect-ratio: 1040 / 1538; max-height: 76vh;
  -webkit-mask-image: linear-gradient(#000 78%, transparent); mask-image: linear-gradient(#000 78%, transparent); }
.phone::before { content: ''; position: absolute; inset: 2.2% 2.2% 0; border-radius: 13.5% / 9.1%; box-shadow: 0 40px 70px -30px rgba(22, 34, 70, 0.45); }
.phone picture { position: absolute; inset: 0; z-index: 1; opacity: 0; transform: translateY(14px) scale(0.985); transition: opacity 0.3s linear 0.45s, transform 0.9s cubic-bezier(.2,.8,.2,1); }
.phone picture.on { z-index: 2; opacity: 1; transform: none; transition: opacity 0.5s cubic-bezier(.2,.8,.2,1), transform 0.9s cubic-bezier(.2,.8,.2,1); }
.phone img { width: 100%; height: 100%; object-fit: contain; object-position: top; display: block; }
.steps { list-style: none; }
.step { min-height: 74vh; display: flex; flex-direction: column; justify-content: center; max-width: 440px; opacity: 0.35; transition: opacity 0.6s; }
.step.on { opacity: 1; }
.step-shot { display: none; }
.num { font-size: 13px; font-weight: 600; letter-spacing: 0.1em; color: var(--lapis); }
.step h3 { margin: 14px 0; font-family: var(--serif); font-weight: 360; font-size: clamp(28px, 2.6vw, 40px); line-height: 1.1; letter-spacing: -0.018em; }
.step p { font-size: 17px; line-height: 1.6; color: var(--ink-2); }

/* Pillars */
.pillars { position: relative; background: var(--ink); color: var(--cream); padding: 18vh clamp(20px, 4.4vw, 72px) 16vh; }
.pillars .label { color: rgba(239, 234, 225, 0.62); }
.pillars-head { max-width: 900px; margin-bottom: 9vh; }
.plist { list-style: none; border-top: 1px solid rgba(239, 234, 225, 0.16); }
.pillar { display: flex; align-items: baseline; gap: clamp(18px, 3vw, 48px); padding: 2.2vh 0; border-bottom: 1px solid rgba(239, 234, 225, 0.16); cursor: default; }
.pnum { font-size: 13px; font-weight: 600; letter-spacing: 0.1em; color: rgba(239, 234, 225, 0.5); width: 2.2em; flex: none; }
.pname { font-family: var(--serif); font-weight: 320; font-size: clamp(34px, 5.4vw, 84px); line-height: 1; letter-spacing: -0.025em; transition: transform 0.5s cubic-bezier(.2,.8,.2,1); }
.pillar:hover .pname { transform: translateX(14px); font-style: italic; }
.follow { position: fixed; left: 0; top: 0; width: 280px; height: 200px; margin: -100px 0 0 -140px; pointer-events: none; z-index: 60; }
.follow img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transform: scale(0.94); transition: opacity 0.35s, transform 0.5s cubic-bezier(.2,.8,.2,1); }
.follow img.on { opacity: 1; transform: none; }

/* Close */
.cta { padding: 20vh clamp(20px, 4.4vw, 72px) 14vh; text-align: center; }
.cta h2 { font-family: var(--serif); font-weight: 330; font-size: clamp(42px, 6vw, 96px); line-height: 1.02; letter-spacing: -0.028em; text-wrap: balance; }
.cta-media { width: min(580px, 100%); aspect-ratio: 1080 / 520; margin: 8vh auto 6vh; overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent); mask-image: linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent); }
.cta-media picture, .cta-media img { display: block; width: 100%; height: 100%; object-fit: cover; }
.cta-sub { font-size: 17px; color: var(--ink-2); }
.stores { display: flex; gap: 12px; justify-content: center; margin-top: 26px; flex-wrap: wrap; }

.foot { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 28px clamp(20px, 4.4vw, 72px) 36px; border-top: 1px solid rgba(22, 34, 70, 0.14); font-size: 13px; color: var(--ink-2); }
.foot nav { display: flex; gap: 22px; }
.foot a:hover { color: var(--ink); }

/* Phone and tablet */
@media (max-width: 899px) {
  .hero { height: 210vh; }
  .hero .stage { grid-template-columns: 1fr; grid-template-rows: auto auto; align-items: start; gap: 22px; padding: 76px 20px 28px; height: auto; }
  .hero-fig { order: -1; max-width: none; }
  .hero-media { aspect-ratio: auto; height: 44svh; }
  .hero h1 { margin: 10px 0 14px; font-size: clamp(38px, 10.4vw, 56px); }
  .lede { font-size: 16px; }
  .ctas { margin-top: 20px; }
  .ctas .pill { height: 48px; padding: 0 20px; }
  .hint, .link { display: none; }
  .gap { height: 320vh; }
  .cards .card:nth-child(odd) { left: 3% !important; width: 30vw !important; }
  .cards .card:nth-child(even) { left: auto !important; right: 3%; width: 32vw !important; }
  .lines::before { content: ''; position: absolute; inset: 20% -10%; background: radial-gradient(closest-side, var(--paper) 60%, rgba(227,225,217,0)); }
  .lines { place-items: start center; padding-top: 30svh; }
  .line { position: relative; }
  .how { padding-top: 14vh; }
  .how-grid { grid-template-columns: 1fr; }
  .phone-col { display: none; }
  .step { opacity: 1; min-height: 0; padding: 0 0 12vh; max-width: none; }
  .step-shot { display: block; width: min(330px, 84vw); margin: 0 auto 30px; aspect-ratio: 1040 / 1538; max-height: 62svh;
    -webkit-mask-image: linear-gradient(#000 74%, transparent); mask-image: linear-gradient(#000 74%, transparent); }
  .step-shot img { width: 100%; height: 100%; object-fit: contain; object-position: top; }
  .pillar:hover .pname { transform: none; font-style: normal; }
  .follow { display: none; }
  .foot { flex-direction: column; align-items: flex-start; }
  .ask { grid-template-columns: 1fr; padding: 12vh 20px 14vh; gap: 28px; }
  .qs { margin-top: 24px; }
  .q { font-size: 15px; padding: 11px 17px; }
  .answer { min-height: 0; border-radius: 22px; }
  .a-text { font-size: 21px; min-height: 8.2em; }
}

/* Reduced motion: no smooth scroll, no pinning, end states shown */
.rm .loader, .rm .hint { display: none; }
.rm .hero, .rm .gap { height: auto; }
.rm .hero .stage, .rm .gap .stage { position: relative; height: auto; min-height: 100svh; }
.rm .zoom .colour, .rm .card .colour { opacity: 1; }
.rm .gap .stage { overflow: visible; padding: 10vh 0; }
.rm .cards { position: static; height: auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 0 clamp(20px, 4.4vw, 72px); margin-top: 6vh; }
.rm .card { position: relative; left: auto !important; top: auto !important; width: auto !important; }
.rm .card:nth-child(n+4) { display: none; }
.rm .lines { position: static; display: flex; flex-direction: column; gap: 8vh; }
.rm .step { opacity: 1; }
.rm .caret { display: none; }
.rm .srcs li { opacity: 1; transform: none; transition: none; }
</style>
