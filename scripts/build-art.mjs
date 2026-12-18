// Builds the fresco images for the home page.
// Downloads public-domain originals from Wikimedia Commons once (cached in
// node_modules/.cache), cuts the crops below and writes AVIF + WebP at several
// widths into public/art. Runs before `vite build` (see package.json).
// If the network is not reachable (local sandbox), it keeps whatever is cached
// and never fails the build.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const ROOT = new URL('..', import.meta.url).pathname
const CACHE = join(ROOT, 'node_modules/.cache/fides-art')
const SRC = join(CACHE, 'src')
const OUT = join(ROOT, 'public/art')
const UA = 'FidesWebsiteBuild/1.0 (https://www.joinfides.com)'

// Public domain, faithful reproductions of the flat frescoes.
const SOURCES = {
  adam: 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Creaci%C3%B3n_de_Ad%C3%A1n.jpg', // 4256x2843
  sun: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Michelangelo_-_Creation_of_Sun_Moon_and_Planets.jpg', // 4253x2590
  delphic: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Michelangelo_-_Delphic_Sibyl.jpg', // 2659x3991
  ceiling: 'https://upload.wikimedia.org/wikipedia/commons/f/f0/Sistine_Chapel_ceiling%2C_Creation_of_Adam.jpg', // 6720x4480
  // Wider range of artists and centuries. The originals are huge, so these use
  // Wikimedia's standard 3840px thumbnails (one of its allowed widths).
  // Giotto, Lamentation (The Mourning of Christ), c. 1305, fresco, Scrovegni Chapel, Padua
  giotto: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Giotto_-_Scrovegni_-_-36-_-_Lamentation_%28The_Mourning_of_Christ%29_adj.jpg/3840px-Giotto_-_Scrovegni_-_-36-_-_Lamentation_%28The_Mourning_of_Christ%29_adj.jpg', // 3840x3552
  // Fra Angelico, The Annunciation, c. 1425-1426, tempera on panel, Museo del Prado, Madrid (main panel)
  angelico: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/La_Anunciaci%C3%B3n%2C_by_Fra_Angelico%2C_from_Prado_in_Google_Earth_-_main_panel.jpg/3840px-La_Anunciaci%C3%B3n%2C_by_Fra_Angelico%2C_from_Prado_in_Google_Earth_-_main_panel.jpg', // 3840x3054
  // Caravaggio, The Calling of Saint Matthew, 1599-1600, oil on canvas, Contarelli Chapel, San Luigi dei Francesi, Rome
  caravaggio: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Caravaggio%2C_Michelangelo_Merisi_da_-_The_Calling_of_Saint_Matthew_-_1599-1600_%28hi_res%29.jpg/3840px-Caravaggio%2C_Michelangelo_Merisi_da_-_The_Calling_of_Saint_Matthew_-_1599-1600_%28hi_res%29.jpg', // 3840x3592
  // Rembrandt, The Return of the Prodigal Son, c. 1668, oil on canvas, Hermitage Museum, Saint Petersburg
  rembrandt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Rembrandt_Harmensz_van_Rijn_-_Return_of_the_Prodigal_Son_-_Google_Art_Project.jpg/3840px-Rembrandt_Harmensz_van_Rijn_-_Return_of_the_Prodigal_Son_-_Google_Art_Project.jpg', // 3840x5011
}

// Crops in source pixels: [left, top, width, height]. widths = output widths.
// duo = also write a lapis duotone version.
export const CROPS = {
  'bay':          { src: 'adam',    box: null,                       widths: [1200, 2000, 3000, 4256], duo: true },
  'hands':        { src: 'adam',    box: [1180, 1060, 1080, 520],    widths: [800, 1080], duo: true },
  // Native-res detail of the hands for the WebGL hero (src/lib/frescoGL.ts, DETAIL box)
  'hands-hi':     { src: 'adam',    box: [800, 650, 1800, 1300],     widths: [1800], q: 90 },
  'adam-face':    { src: 'adam',    box: [470, 1060, 600, 520],      widths: [400, 600], duo: true },
  'god-face':     { src: 'adam',    box: [2250, 780, 600, 460],      widths: [400, 600], duo: true },
  'angels':       { src: 'adam',    box: [2690, 740, 820, 700],      widths: [500, 820], duo: true },
  'ignudo':       { src: 'adam',    box: [2460, 0, 1260, 640],       widths: [700, 1260], duo: true },
  'sun-god':      { src: 'sun',     box: [2540, 370, 720, 600],      widths: [480, 720], duo: true },
  'sun':          { src: 'sun',     box: [1440, 380, 920, 520],      widths: [600, 920], duo: true },
  'sun-wide':     { src: 'sun',     box: [1780, 360, 2100, 1520],    widths: [1000, 2100], duo: true },
  'sibyl-face':   { src: 'delphic', box: [1020, 1140, 760, 760],     widths: [480, 760], duo: true },
  'sibyl':        { src: 'delphic', box: [600, 1140, 1420, 1880],    widths: [700, 1420], duo: true },
  'ceiling':      { src: 'ceiling', box: null,                       widths: [1000, 1600], duo: false },
  // Mary holding Christ
  'lamentation':  { src: 'giotto',     box: [499, 2131, 2150, 1208],  widths: [700, 1400], duo: true },
  // Gabriel and Mary
  'annunciation': { src: 'angelico',   box: [1728, 825, 1843, 1161],  widths: [700, 1400], duo: true },
  // Christ pointing at Matthew, in the light from the window
  'calling':      { src: 'caravaggio', box: [960, 1078, 2611, 1185],  widths: [900, 1800], duo: true },
  // The father's hands on his son's back
  'prodigal':     { src: 'rembrandt',  box: [307, 1403, 1690, 1904],  widths: [700, 1400], duo: true },
}

// Duotone ramp: ink navy -> lapis -> warm paper (from the App Store set).
const RAMP = [
  [0.0, [18, 27, 58]],
  [0.55, [86, 106, 160]],
  [1.0, [233, 230, 222]],
]
function lut() {
  const t = new Uint8Array(256 * 3)
  for (let i = 0; i < 256; i++) {
    const v = Math.pow(i / 255, 0.92)
    let a = RAMP[0], b = RAMP[RAMP.length - 1]
    for (let k = 0; k < RAMP.length - 1; k++) if (v >= RAMP[k][0] && v <= RAMP[k + 1][0]) { a = RAMP[k]; b = RAMP[k + 1] }
    const f = (v - a[0]) / (b[0] - a[0] || 1)
    for (let c = 0; c < 3; c++) t[i * 3 + c] = Math.round(a[1][c] + (b[1][c] - a[1][c]) * f)
  }
  return t
}
const LUT = lut()

async function download(name, url) {
  const file = join(SRC, name + '.jpg')
  if (existsSync(file)) return file
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    console.log('[art] downloaded', name)
    await new Promise((r) => setTimeout(r, 1500))
    return file
  } catch (e) {
    console.warn('[art] could not download', name, String(e))
    return null
  }
}

async function duotone(pipeline) {
  const { data, info } = await pipeline.clone().greyscale().raw().toBuffer({ resolveWithObject: true })
  const out = Buffer.alloc(info.width * info.height * 3)
  for (let i = 0, j = 0; i < data.length; i += info.channels, j += 3) {
    const g = data[i]
    out[j] = LUT[g * 3]; out[j + 1] = LUT[g * 3 + 1]; out[j + 2] = LUT[g * 3 + 2]
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
}

async function main() {
  mkdirSync(SRC, { recursive: true })
  mkdirSync(OUT, { recursive: true })
  const files = {}
  for (const [k, u] of Object.entries(SOURCES)) files[k] = await download(k, u)

  const manifest = {}
  for (const [name, c] of Object.entries(CROPS)) {
    const file = files[c.src]
    if (!file) continue
    try {
    const key = createHash('sha1').update(JSON.stringify(c) + JSON.stringify(RAMP) + 'v3').digest('hex').slice(0, 8)
    // Built files live in the cache (kept between Vercel builds) and are copied to public/art.
    const done = join(CACHE, 'out', name + '.' + key)
    const meta = await sharp(file).metadata()
    const box = c.box ?? [0, 0, meta.width, meta.height]
    manifest[name] = { w: box[2], h: box[3], widths: c.widths.filter((w) => w <= box[2]), duo: !!c.duo }
    if (existsSync(done)) { cpSync(done, OUT, { recursive: true }); console.log('[art] cached', name); continue }
    const tmp = done + '.tmp'
    rmSync(tmp, { recursive: true, force: true })
    mkdirSync(tmp, { recursive: true })
    let base = sharp(file, { limitInputPixels: false })
    if (c.box) base = base.extract({ left: box[0], top: box[1], width: box[2], height: box[3] })
    const baseBuf = await base.toColourspace('srgb').toBuffer()
    const variants = [['', sharp(baseBuf)]]
    if (c.duo) variants.push(['-duo', await duotone(sharp(baseBuf))])
    for (const [suffix, img] of variants) {
      const buf = await img.png().toBuffer()
      for (const w of manifest[name].widths) {
        const r = sharp(buf).resize({ width: w, kernel: 'lanczos3' }).sharpen({ sigma: w < box[2] ? 0.6 : 0.4 })
        await r.clone().avif({ quality: 62, effort: 4, chromaSubsampling: '4:4:4' }).toFile(join(tmp, `${name}${suffix}-${w}.avif`))
        await r.clone().webp({ quality: c.q ?? 82 }).toFile(join(tmp, `${name}${suffix}-${w}.webp`))
      }
    }
    renameSync(tmp, done)
    cpSync(done, OUT, { recursive: true })
    console.log('[art] built', name)
    } catch (e) {
      console.warn('[art] could not build', name, String(e))
      delete manifest[name]
    }
  }

  // Contact sheet for checking crops on a preview: /art/index.html
  const rows = Object.entries(manifest).map(([n, m]) => {
    const w = m.widths[m.widths.length - 1]
    const duo = m.duo ? `<img src="${n}-duo-${w}.webp" loading="lazy">` : ''
    return `<figure><figcaption>${n} ${m.w}x${m.h}</figcaption><img src="${n}-${w}.webp" loading="lazy">${duo}</figure>`
  })
  writeFileSync(join(OUT, 'index.html'), `<!doctype html><meta name="robots" content="noindex"><style>body{background:#E3E1D9;font:14px system-ui;margin:20px}figure{margin:0 0 30px}img{max-width:48%;margin-right:1%}</style>${rows.join('')}`)
}

main().catch((e) => { console.warn('[art] skipped:', e); })
