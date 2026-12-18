// WebGL2 hero: the Creation of Adam drawn by one shader.
// Blue duotone made from the painting's own light and dark, a side light that
// follows the pointer like a candle, raking light over the plaster, a small
// light between the two fingers, a lens pull while zooming and a halftone edge.
// Returns null when WebGL2 isn't there, so the page keeps the plain pictures.

export interface FrescoFrame {
  x: number // translate of the image, css px (same numbers as the DOM .zoom)
  y: number
  s: number // scale
  colour: number // 0 blue, 1 full colour
  spark: number // 0..1 light between the fingers
  reveal: number // 0..1 intro
}

interface Opts {
  host: HTMLElement
  colourImg: HTMLImageElement
  read: () => FrescoFrame
  small: boolean
  label: string
}

const AR = 4256 / 2843
// hands-hi crop in scripts/build-art.mjs: [800, 650, 1800, 1300] of 4256x2843
const DETAIL = [800 / 4256, 650 / 2843, 1800 / 4256, 1300 / 2843]
const GAP = [0.3929, 0.4748]

const VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); gl_Position = vec4(p*2.-1., 0., 1.); }`

const FS = `#version 300 es
precision highp float;
uniform sampler2D u_base, u_det;
uniform vec2 u_size; uniform float u_dpr;
uniform vec4 u_view; uniform vec4 u_detBox; uniform float u_hasDet;
uniform float u_colour, u_spark, u_reveal, u_time, u_fade, u_lens, u_ca;
uniform vec2 u_light, u_gap;
uniform float u_band, u_step;
out vec4 o;

float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 ramp(float v){
  v = pow(clamp(v, 0., 1.), 0.92);
  vec3 a = vec3(18., 27., 58.)/255., b = vec3(86., 106., 160.)/255., c = vec3(233., 230., 222.)/255.;
  return v < 0.55 ? mix(a, b, v/0.55) : mix(b, c, (v-0.55)/0.45);
}
vec3 tex(vec2 uv){
  vec3 c = texture(u_base, uv).rgb;
  vec2 d = (uv - u_detBox.xy) / u_detBox.zw;
  vec2 e = smoothstep(0., 0.05, d) * smoothstep(0., 0.05, 1. - d);
  vec3 h = texture(u_det, clamp(d, 0., 1.)).rgb;
  return mix(c, h, e.x*e.y*u_hasDet);
}
vec3 paint(vec2 uv){ vec3 c = tex(uv); return mix(ramp(lum(c)), c, u_colour); }
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float edge(vec2 p){
  vec2 e = min(p, u_size - p);
  float de = min(e.x, e.y) + (noise(p*0.011 + u_time*0.04) - 0.5)*u_band*0.35;
  float t = clamp((de - u_band*0.1)/u_band, 0., 1.);
  vec2 q = (p - u_size*0.5)/(u_size*0.5);
  float r = length(q) + (noise(p*0.02) - 0.5)*0.2;
  float rv = clamp((u_reveal*2.3 - r)/0.45, 0., 1.);
  return t*rv;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, u_size.y*u_dpr - gl_FragCoord.y)/u_dpr;

  // Halftone edge: one dot per cell, its size set by the mask at the cell centre
  vec2 cell = (floor(p/u_step) + 0.5)*u_step;
  float m = edge(cell);
  float rad = sqrt(m)*u_step*0.72;
  float a = 1. - smoothstep(rad - 0.7, rad + 0.7, length(p - cell));
  if (m >= 0.999) a = 1.;
  a *= u_fade;
  if (a <= 0.001) { o = vec4(0.); return; }

  // Lens: slight barrel while the view pulls out
  vec2 c0 = u_size*0.5;
  vec2 q = (p - c0)/u_size.y;
  vec2 pd = c0 + q*(1. + u_lens*dot(q, q))*u_size.y;
  vec2 uv = (pd - u_view.xy)/u_view.zw;
  vec2 off = normalize(q + 1e-5)*u_ca/u_view.zw;

  vec3 col = vec3(paint(uv + off).r, paint(uv).g, paint(uv - off).b);

  // Raking light: a normal from the painting's brightness, lit from the candle
  vec2 px = 1.5/u_view.zw;
  float l0 = lum(texture(u_base, uv).rgb);
  float lx = lum(texture(u_base, uv + vec2(px.x, 0.)).rgb);
  float ly = lum(texture(u_base, uv + vec2(0., px.y)).rgb);
  vec3 n = normalize(vec3((l0 - lx)*9., (l0 - ly)*9., 1.));
  vec3 L = normalize(vec3(u_light - p, u_size.y*0.5));
  float dif = max(dot(n, L), 0.);
  float d = length(u_light - p)/u_size.y;
  col *= 0.86 + 0.2*dif;
  col *= 1. - 0.22*smoothstep(0.25, 1.2, d);
  col += vec3(1., 0.8, 0.52)*exp(-d*d*6.)*mix(0.045, 0.03, u_colour);

  // Light in the gap between the fingers; it shortens and fades as you scroll
  vec2 G = u_view.xy + u_gap*u_view.zw;
  float r0 = u_view.z*0.0105;
  vec2 g = p - G;
  vec2 ax = normalize(vec2(1., -0.62));
  float al = dot(g, ax), ac = dot(g, vec2(-ax.y, ax.x));
  float len = r0*(0.15 + 0.85*u_spark);
  float fil = exp(-ac*ac/(r0*r0*0.012))*(1. - smoothstep(len*0.3, len, abs(al)));
  float bloom = exp(-dot(g, g)/(r0*r0*2.));
  float halo = exp(-dot(g, g)/(r0*r0*22.));
  float flick = 0.88 + 0.08*sin(u_time*2.3) + 0.04*sin(u_time*6.1 + 1.3);
  vec3 gold = vec3(1., 0.74, 0.32);
  float sp = u_spark*flick;
  col = mix(col, col*vec3(1.05, 0.93, 0.78), halo*0.5*sp);
  col += gold*(fil*1.1 + bloom*0.32 + halo*0.05)*sp;

  // Fine grain
  col += (hash(floor(p*u_dpr) + fract(u_time)*97.) - 0.5)*0.03;

  o = vec4(col*a, a);
}`

function shader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null }
  return s
}

function fit(img: HTMLImageElement, maxW: number): TexImageSource {
  if (img.naturalWidth <= maxW) return img
  const c = document.createElement('canvas')
  c.width = maxW
  c.height = Math.round(maxW * img.naturalHeight / img.naturalWidth)
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.drawImage(img, 0, 0, c.width, c.height)
  return c
}

function upload(gl: WebGL2RenderingContext, unit: number, src: TexImageSource) {
  const t = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4)
  return t
}

function loadImg(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const i = new Image()
    i.decoding = 'async'
    i.onload = () => res(i)
    i.onerror = () => res(null)
    i.src = src
  })
}

export async function startFresco(o: Opts): Promise<(() => void) | null> {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' })
  if (!ctx) return null
  const gl: WebGL2RenderingContext = ctx
  const vs = shader(gl, gl.VERTEX_SHADER, VS), fs = shader(gl, gl.FRAGMENT_SHADER, FS)
  if (!vs || !fs) return null
  const prog = gl.createProgram()!
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null

  try { await o.colourImg.decode() } catch { /* not loaded yet */ }
  if (!o.colourImg.complete || !o.colourImg.naturalWidth) {
    await new Promise((r) => o.colourImg.addEventListener('load', r, { once: true }))
  }
  const detail = await loadImg('/art/hands-hi-1800.webp')

  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
  gl.useProgram(prog)
  upload(gl, 0, fit(o.colourImg, Math.min(maxTex, o.small ? 2400 : 4256)))
  if (detail) upload(gl, 1, fit(detail, Math.min(maxTex, 1800)))
  else upload(gl, 1, o.colourImg)
  const U = (n: string) => gl.getUniformLocation(prog, n)
  gl.uniform1i(U('u_base'), 0)
  gl.uniform1i(U('u_det'), 1)
  gl.uniform4fv(U('u_detBox'), DETAIL)
  gl.uniform1f(U('u_hasDet'), detail ? 1 : 0)
  gl.uniform2fv(U('u_gap'), GAP)
    gl.uniform1f(U('u_step'), o.small ? 7 : 9)
  const u = {
    size: U('u_size'), dpr: U('u_dpr'), view: U('u_view'), colour: U('u_colour'), spark: U('u_spark'),
    reveal: U('u_reveal'), time: U('u_time'), fade: U('u_fade'), lens: U('u_lens'), ca: U('u_ca'), light: U('u_light'),
  }
  gl.disable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 0)

  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', o.label)
  o.host.appendChild(canvas)

  let w = 0, h = 0, dpr = 1
  const resize = () => {
    const r = o.host.getBoundingClientRect()
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    w = r.width; h = r.height
    canvas.width = Math.max(1, Math.round(w * dpr))
    canvas.height = Math.max(1, Math.round(h * dpr))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(U('u_band'), Math.max(36, Math.min(100, w * 0.11)))
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(o.host)

  // Candle: follows the pointer on desktop, drifts on its own otherwise
  let pX = 0, pY = 0, pT = -1e9
  const onMove = (e: PointerEvent) => { pX = e.clientX; pY = e.clientY; pT = performance.now() }
  window.addEventListener('pointermove', onMove, { passive: true })
  let lx = 0, ly = 0, first = true

  let visible = true
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame) })
  io.observe(o.host)

  let lost = false
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; o.host.classList.remove('gl-on') })

  const t0 = performance.now()
  let last = t0, prevS = NaN, vel = 0, fade = 0, raf = 0
  function frame(now: number) {
    raf = 0
    if (lost || !visible) return
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    const f = o.read()
    const t = (now - t0) / 1000

    // Image box in css px (same layout as the DOM .zoom)
    const imgW = w, imgH = w / AR, top0 = (h - imgH) / 2
    const vx = f.x, vy = top0 + f.y, vw = f.s * imgW, vh = f.s * imgH

    // Zoom speed drives the lens pull and the colour split
    if (!isNaN(prevS) && dt > 0) vel += ((Math.abs(f.s - prevS) / dt) - vel) * 0.12
    prevS = f.s
    const v = Math.min(1, vel / 3)

    const r = o.host.getBoundingClientRect()
    const recent = now - pT < 2600 && pX >= r.left - 200 && pX <= r.right + 200 && pY >= r.top - 200 && pY <= r.bottom + 200
    const tx = recent ? pX - r.left : w * (0.32 + 0.22 * Math.sin(t * 0.31)) , ty = recent ? pY - r.top : h * (0.3 + 0.18 * Math.cos(t * 0.23))
    if (first) { lx = tx; ly = ty; first = false }
    lx += (tx - lx) * Math.min(1, dt * 3.2); ly += (ty - ly) * Math.min(1, dt * 3.2)

    fade = Math.min(1, fade + dt / 0.7)
    if (fade >= 1 && !o.host.classList.contains('gl-on')) o.host.classList.add('gl-on')

    gl.uniform2f(u.size, w, h)
    gl.uniform1f(u.dpr, dpr)
    gl.uniform4f(u.view, vx, vy, vw, vh)
    gl.uniform1f(u.colour, f.colour)
    gl.uniform1f(u.spark, f.spark)
    gl.uniform1f(u.reveal, f.reveal)
    gl.uniform1f(u.time, t)
    gl.uniform1f(u.fade, fade)
    gl.uniform1f(u.lens, -0.10 * v)
    gl.uniform1f(u.ca, 2.6 * v)
    gl.uniform2f(u.light, lx, ly)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    lost = true
    ro.disconnect(); io.disconnect()
    window.removeEventListener('pointermove', onMove)
    o.host.classList.remove('gl-on')
    canvas.remove()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
