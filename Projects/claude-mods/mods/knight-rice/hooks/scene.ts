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
  if (t.scene !== 'space' && t.scene !== 'ocean') for (let x = 0; x < cols; x++) {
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
  } else if (t.scene === 'mountains') {
    const snow = mix(t.bg, t.fg, 0.3)
    const peak = (cx: number, h: number, color: string, cap: boolean) => {
      for (let k = 0; k < h; k++) {
        const w = Math.floor(k * 1.7)
        for (let i = -w; i <= w; i++) set(cx + i, ground - h + 1 + k, '█', cap && k < h / 4 ? snow : color)
      }
    }
    for (let x = 0; x < cols + 14; x += 16 + Math.floor(r() * 10)) peak(x, 3 + Math.floor(r() * 5), far, false)
    for (let x = 6; x < cols + 14; x += 26 + Math.floor(r() * 16)) peak(x, Math.min(sceneH, 6 + Math.floor(r() * 5)), near, true)
  } else if (t.scene === 'ocean') {
    const depth = Math.min(6, sceneH - 5)
    for (let x = 0; x < cols; x++) {
      const top = ground - depth + Math.round(Math.sin(x / 5) + 0.6 * Math.sin(x / 2.3))
      for (let y = top; y <= ground; y++) set(x, y, y === top ? '▄' : '█', y < ground - depth / 2 ? far : near)
      if (r() < 0.12) set(x, top + 2, '~', glow)
    }
    // a sailing ship, resting on the waves
    const cx = Math.floor(cols * 0.6), deck = ground - depth - 1
    for (let i = -7; i <= 7; i++) set(cx + i, deck, '█', near)
    for (let i = -5; i <= 5; i++) set(cx + i, deck + 1, '█', near)
    for (let k = 1; k <= 6; k++) { set(cx, deck - k, '│', near); for (let i = 1; i <= 7 - k; i++) set(cx + i, deck - k, '█', far) }
    set(cx, deck - 7, '▶', glow)
  } else if (t.scene === 'space') {
    for (let i = 0; i < Math.floor(cols * rows / 60); i++) set(Math.floor(r() * cols), Math.floor(r() * ground), r() < 0.2 ? '✦' : '·', star)
    const ball = (cx: number, cy: number, size: number, color: string) => {
      for (let y = -size; y <= size; y++) for (let x = -size * 2; x <= size * 2; x++)
        if ((x / 2) ** 2 + y * y <= size * size) set(cx + x, cy + y, '█', color)
    }
    const px = Math.floor(cols * 0.62), py = Math.floor(ground * 0.5), size = Math.min(6, Math.floor(ground / 4))
    ball(px, py, size, near)
    for (let x = -size * 3 - 2; x <= size * 3 + 2; x++) set(px + x, py + Math.round(-x / 9), '━', glow)   // ring
    ball(Math.floor(cols * 0.2), Math.floor(ground * 0.75), 2, far)
    for (let x = 0; x < cols; x++) {                                                                       // ground with craters
      const h = 2 + Math.round(Math.sin(x / 11) + 0.5 * Math.sin(x / 4))
      for (let y = ground; y > ground - h; y--) set(x, y, '█', near)
    }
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
export type Face = 'watch' | 'left' | 'right' | 'win' | 'hurt' | 'sleep'
// Rows 8 and 9 are the eyes: E takes a color from the mood
const FACES: Record<Face, [string, string]> = {
  watch: ['...MWWMMMMWWM...', '...MMMMMMMMMM...'],
  left:  ['...WWMMMMWWMM...', '...MMMMMMMMMM...'],
  right: ['...MMWWMMMMWW...', '...MMMMMMMMMM...'],
  win:   ['...MEEMMMMEEM...', '...MEEMMMMEEM...'],
  hurt:  ['...EMMMMMMMME...', '...MEEMMMMEEM...'],
  sleep: ['...MMMMMMMMMM...', '...MEEMMMMEEM...'],
}
export function knight(t: Theme, face: Face = 'watch'): Cell[][] {
  const E = face === 'hurt' ? t.ansi[1]! : face === 'win' ? t.ansi[2]! : t.muted
  const rows = KNIGHT.map((row, y) => (y === 8 ? FACES[face][0] : y === 9 ? FACES[face][1] : row))
  const pal: Record<string, string> = { E, O: '#6b7a45', o: '#4a5530', G: '#28282c', B: t.accent2, M: '#3e3e4a', W: t.fg, V: '#8a7a55', P: '#5c5238', F: t.accent }
  const out: Cell[][] = []
  for (let y = 0; y < rows.length; y += 2) {
    const top = rows[y]!, bot = rows[y + 1] ?? ''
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
