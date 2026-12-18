// Draws a halftone edge mask: solid in the middle, breaking into dots that
// shrink to nothing at the chosen edges. Used as a CSS mask over the fresco.
export type Sides = { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean }

export async function halftoneMask(
  w: number,
  h: number,
  opts: { band?: number; step?: number; sides?: Sides; dpr?: number } = {},
): Promise<string> {
  const dpr = Math.min(opts.dpr ?? window.devicePixelRatio ?? 1, 2)
  const band = opts.band ?? 120
  const step = opts.step ?? 9
  const s = { top: true, right: true, bottom: true, left: true, ...opts.sides }
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * dpr))
  c.height = Math.max(1, Math.round(h * dpr))
  const g = c.getContext('2d')!
  g.scale(dpr, dpr)
  g.fillStyle = '#000'
  const edge = (x: number, y: number) => {
    let d = Infinity
    if (s.left) d = Math.min(d, x)
    if (s.right) d = Math.min(d, w - x)
    if (s.top) d = Math.min(d, y)
    if (s.bottom) d = Math.min(d, h - y)
    return d
  }
  // solid core
  const l = s.left ? band : 0, r = s.right ? band : 0, t = s.top ? band : 0, b = s.bottom ? band : 0
  g.fillRect(l, t, w - l - r, h - t - b)
  // dots on a 45 degree grid in the band
  const rot = Math.PI / 4, cos = Math.cos(rot), sin = Math.sin(rot)
  const R = Math.hypot(w, h)
  for (let u = -R; u < R; u += step) {
    for (let v = -R; v < R; v += step) {
      const x = w / 2 + u * cos - v * sin
      const y = h / 2 + u * sin + v * cos
      if (x < -step || y < -step || x > w + step || y > h + step) continue
      const d = edge(x, y)
      if (d >= band + step) continue
      const k = Math.max(0, Math.min(1, d / band))
      const rad = step * 0.78 * Math.pow(k, 0.85)
      if (rad < 0.35) continue
      g.beginPath()
      g.arc(x, y, rad, 0, Math.PI * 2)
      g.fill()
    }
  }
  const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
  return URL.createObjectURL(blob)
}
