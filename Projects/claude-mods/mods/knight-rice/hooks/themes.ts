export type Scene = 'castle' | 'city' | 'forest' | 'mountains' | 'ocean' | 'space'
export const SCENES: readonly Scene[] = ['castle', 'city', 'forest', 'mountains', 'ocean', 'space']
export type Theme = {
  id: string; name: string; scene: Scene
  bg: string; fg: string; crust: string; surface: string; muted: string
  accent: string; accent2: string; accent3: string
  ansi: readonly string[]   // 16 colors
  cursor: string; selection: string
}

export const THEMES: readonly Theme[] = [
  { id: 'catppuccin', name: 'Catppuccin Mocha', scene: 'castle',
    bg: '#1e1e2e', fg: '#cdd6f4', crust: '#11111b', surface: '#313244', muted: '#6c7086',
    accent: '#cba6f7', accent2: '#89b4fa', accent3: '#b4befe', cursor: '#b4befe', selection: '#45475a',
    ansi: ['#45475a','#f38ba8','#a6e3a1','#f9e2af','#89b4fa','#cba6f7','#94e2d5','#bac2de',
           '#585b70','#f38ba8','#a6e3a1','#f9e2af','#89b4fa','#cba6f7','#94e2d5','#a6adc8'] },
  { id: 'tokyo-night', name: 'Tokyo Night', scene: 'city',
    bg: '#1a1b26', fg: '#c0caf5', crust: '#16161e', surface: '#292e42', muted: '#565f89',
    accent: '#7aa2f7', accent2: '#bb9af7', accent3: '#7dcfff', cursor: '#c0caf5', selection: '#33467c',
    ansi: ['#15161e','#f7768e','#9ece6a','#e0af68','#7aa2f7','#bb9af7','#7dcfff','#a9b1d6',
           '#414868','#f7768e','#9ece6a','#e0af68','#7aa2f7','#bb9af7','#7dcfff','#c0caf5'] },
  { id: 'nord', name: 'Nord', scene: 'forest',
    bg: '#2e3440', fg: '#d8dee9', crust: '#242933', surface: '#3b4252', muted: '#616e88',
    accent: '#88c0d0', accent2: '#81a1c1', accent3: '#b48ead', cursor: '#d8dee9', selection: '#434c5e',
    ansi: ['#3b4252','#bf616a','#a3be8c','#ebcb8b','#81a1c1','#b48ead','#88c0d0','#e5e9f0',
           '#4c566a','#bf616a','#a3be8c','#ebcb8b','#81a1c1','#b48ead','#8fbcbb','#eceff4'] },
  { id: 'kanagawa', name: 'Kanagawa', scene: 'castle',
    bg: '#1f1f28', fg: '#dcd7ba', crust: '#16161d', surface: '#2a2a37', muted: '#727169',
    accent: '#7e9cd8', accent2: '#957fb8', accent3: '#7fb4ca', cursor: '#c8c093', selection: '#2d4f67',
    ansi: ['#16161d','#c34043','#76946a','#c0a36e','#7e9cd8','#957fb8','#6a9589','#c8c093',
           '#727169','#e82424','#98bb6c','#e6c384','#7fb4ca','#938aa9','#7aa89f','#dcd7ba'] },
  { id: 'gruvbox', name: 'Gruvbox Dark', scene: 'forest',
    bg: '#282828', fg: '#ebdbb2', crust: '#1d2021', surface: '#3c3836', muted: '#928374',
    accent: '#fabd2f', accent2: '#83a598', accent3: '#8ec07c', cursor: '#ebdbb2', selection: '#504945',
    ansi: ['#282828','#cc241d','#98971a','#d79921','#458588','#b16286','#689d6a','#a89984',
           '#928374','#fb4934','#b8bb26','#fabd2f','#83a598','#d3869b','#8ec07c','#ebdbb2'] },
  { id: 'everforest', name: 'Everforest', scene: 'forest',
    bg: '#2d353b', fg: '#d3c6aa', crust: '#232a2e', surface: '#343f44', muted: '#859289',
    accent: '#a7c080', accent2: '#7fbbb3', accent3: '#83c092', cursor: '#d3c6aa', selection: '#475258',
    ansi: ['#475258','#e67e80','#a7c080','#dbbc7f','#7fbbb3','#d699b6','#83c092','#d3c6aa',
           '#475258','#e67e80','#a7c080','#dbbc7f','#7fbbb3','#d699b6','#83c092','#d3c6aa'] },
]
export const DEFAULT_THEME = 'catppuccin'
export const themeById = (id: string): Theme => THEMES.find(t => t.id === id) ?? THEMES[0]!

/** Blend two #rrggbb colors; t=0 → a, t=1 → b. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)
  const c = [0, 1, 2].map(i => Math.round(p(a, i) * (1 - t) + p(b, i) * t))
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')
}

export function kittyConf(t: Theme): string {
  const lines = [
    `# Written by the knight-rice Claude Code mod (/themes). Theme: ${t.name}`,
    `background ${t.bg}`, `foreground ${t.fg}`,
    `cursor ${t.cursor}`, `cursor_text_color ${t.bg}`,
    `selection_background ${t.selection}`, `selection_foreground ${t.fg}`,
    `url_color ${t.accent2}`,
    `active_border_color ${t.accent}`, `inactive_border_color ${t.surface}`,
    `active_tab_background ${t.accent}`, `active_tab_foreground ${t.crust}`,
    `inactive_tab_background ${t.surface}`, `inactive_tab_foreground ${t.fg}`, `tab_bar_background ${t.crust}`,
    ...t.ansi.map((c, i) => `color${i} ${c}`),
  ]
  return lines.join('\n') + '\n'
}
