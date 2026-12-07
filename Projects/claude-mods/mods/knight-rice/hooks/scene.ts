import { mix, type Theme } from './themes.js'

export type Run = { text: string; color?: string }
export type Grid = Run[][]   // rows of color runs

// Small seeded random so a scene looks the same every redraw.
function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

/** Build a pixel scene (bottom-anchored) for a cols × rows box. */
export function buildScene(t: Theme, cols: number, rows: number): Grid {
  const ch: string[][] = Array.from({ length: rows }, () => Array(cols).fill(' '))
  const co: (string | undefined)[][] = Array.from({ length: rows }, () => Array(cols).fill(undefined))
  const set = (x: number, y: number, c: string, color: string) => {
    if (x >= 0 && x < cols && y >= 0 && y < rows) { ch[y]![x] = c; co[y]![x] = color }
  }
  const far = mix(t.bg, t.surface, 0.55)       // distant shapes
  const near = mix(t.bg, t.surface, 1.0)       // main silhouettes
  const glow = mix(t.bg, t.accent3, 0.45)      // windows / flags
  const star = mix(t.bg, t.fg, 0.35)
  const r = rng(cols * 31 + rows)
  // Sit above the prompt, status line and mascot band so nothing peeks through them
  const ground = rows - 1 - Math.min(12, Math.floor(rows / 3))
  const sceneH = Math.max(6, Math.min(ground - 2, 18))

  // stars + moon in the sky
  for (let i = 0; i < Math.floor(cols * rows / 90); i++) {
    const x = Math.floor(r() * cols), y = Math.floor(r() * Math.max(1, ground - sceneH))
    set(x, y, r() < 0.15 ? '✦' : '·', star)
  }
  set(cols - 9, 2, '●', mix(t.bg, t.accent3, 0.6))

  // distant rolling hills
  for (let x = 0; x < cols; x++) {
    const h = Math.round(3 + 2 * Math.sin(x / 9) + 1.5 * Math.sin(x / 3.7 + 1))
    for (let y = ground; y > ground - h; y--) set(x, y, '█', far)
  }

  if (t.scene === 'city') {
    let x = 0
    while (x < cols) {
      const w = 3 + Math.floor(r() * 6), h = 4 + Math.floor(r() * (sceneH - 4))
      for (let i = 0; i < w; i++) for (let y = ground; y > ground - h; y--) set(x + i, y, '█', near)
      for (let i = 1; i < w - 1; i += 2) for (let y = ground - 1; y > ground - h + 1; y -= 2)
        if (r() < 0.35) set(x + i, y, '▪', glow)
      if (r() < 0.3) set(x + Math.floor(w / 2), ground - h, '╻', near)   // antenna
      x += w + (r() < 0.4 ? 1 : 0)
    }
  } else if (t.scene === 'castle') {
    const mid = Math.floor(cols / 2), half = Math.min(28, Math.floor(cols / 3))
    const wallH = Math.min(6, sceneH - 4), towerH = Math.min(10, sceneH - 2), keepH = Math.min(13, sceneH)
    const block = (x0: number, x1: number, h: number) => {
      for (let x = x0; x <= x1; x++) {
        for (let y = ground; y > ground - h; y--) set(x, y, '█', near)
        if ((x - x0) % 2 === 0) set(x, ground - h, '▄', near)          // crenellations
      }
    }
    block(mid - half, mid + half, wallH)                                  // curtain wall
    block(mid - half - 3, mid - half + 2, towerH)                         // left tower
    block(mid + half - 2, mid + half + 3, towerH)                         // right tower
    block(mid - 5, mid + 5, keepH)                                        // keep
    for (const tx of [mid - half - 1, mid + half + 1, mid])               // arrow slits / windows
      for (let y = ground - 3; y > ground - (tx === mid ? keepH : towerH) + 2; y -= 3) set(tx, y, '▮', glow)
    set(mid, ground - keepH - 1, '│', near); set(mid + 1, ground - keepH - 2, '▶', glow)   // flag
    for (let y = ground; y > ground - 3; y--) for (let x = mid - 1; x <= mid + 1; x++) set(x, y, ' ', t.bg) // gate
    set(mid - 1, ground - 3, '▗', near); set(mid + 1, ground - 3, '▖', near)
  } else {
    // pine forest
    let x = 1
    while (x < cols) {
      const h = 5 + Math.floor(r() * (sceneH - 6)), cx = x
      for (let k = 0; k < h; k++) {
        const y = ground - h + k, w = Math.floor((k + 1) / 2)
        for (let i = -w; i <= w; i++) set(cx + i, y, k === 0 ? '▲' : '█', near)
      }
      set(cx, ground, '█', near)
      x += 3 + Math.floor(r() * 5)
    }
  }

  // compress each row into color runs
  return ch.map((row, y) => {
    const runs: Run[] = []
    row.forEach((c, x) => {
      const color = co[y]![x], last = runs[runs.length - 1]
      if (last && last.color === color) last.text += c
      else runs.push(color === undefined ? { text: c } : { text: c, color })
    })
    return runs
  })
}

// ── Pixel soldier mascot: '.' empty, O helmet olive, o camo spot, G goggle strap, B goggle lens,
//    M balaclava, W eyes, V vest, P pouches, F patch
const KNIGHT = [
  '.....OOOOOO.....',
  '...OOOoOOOOOO...',
  '..OOOOOOOoOOoO..',
  '..OoOOOOOOOOOO..',
  '..GGGGGGGGGGGG..',
  '..GBBBGGGGBBBG..',
  '.OOOOOOOOOOOOOO.',
  '...MMMMMMMMMM...',
  '...MWWMMMMWWM...',
  '...MMMMMMMMMM...',
  '....MMMMMMMM....',
  '.VVVVVMMMMVVVVV.',
  'VVPPVVVVVVVVPPVV',
  'VVPPVVVVVFFVPPVV',
]
export type Cell = { ch: string; fg?: string; bg?: string }
/** Two pixel rows per text row, drawn with half blocks. */
export function knight(t: Theme): Cell[][] {
  const pal: Record<string, string> = { O: '#6b7a45', o: '#4a5530', G: '#28282c', B: t.accent2, M: '#3e3e4a', W: t.fg, V: '#8a7a55', P: '#5c5238', F: t.accent }
  const out: Cell[][] = []
  for (let y = 0; y < KNIGHT.length; y += 2) {
    const top = KNIGHT[y]!, bot = KNIGHT[y + 1] ?? ''
    out.push([...top].map((a, x) => {
      const ta = pal[a], ba = pal[bot[x] ?? '.']
      if (ta && ba) return { ch: '▀', fg: ta, bg: ba }
      if (ta) return { ch: '▀', fg: ta }
      if (ba) return { ch: '▄', fg: ba }
      return { ch: ' ' }
    }))
  }
  return out
}

/** Desktop backdrop: aurora in the theme's accents. */
export function aurora(t: Theme): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>.a{transform-box:fill-box;transform-origin:center;animation:d 48s ease-in-out infinite alternate}.b{animation-duration:64s;animation-delay:-20s}.c{animation-duration:80s;animation-delay:-40s}
@keyframes d{from{transform:translate(-60px,0) scale(1)}to{transform:translate(80px,30px) scale(1.12)}}</style>
<defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90"/></filter></defs>
<rect width="1600" height="1000" fill="${t.crust}"/>
<g filter="url(#f)" opacity="0.5"><ellipse class="a" cx="300" cy="180" rx="420" ry="160" fill="${t.accent}"/>
<ellipse class="a b" cx="1250" cy="140" rx="460" ry="150" fill="${t.accent2}"/>
<ellipse class="a c" cx="1350" cy="880" rx="380" ry="170" fill="${t.accent3}"/></g></svg>`
}
