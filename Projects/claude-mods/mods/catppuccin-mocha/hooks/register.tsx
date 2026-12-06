import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { AURORA } from './scene.js'

// ── Catppuccin Mocha, purple/blue accents (no pink) ─────────────────────
const C = {
  crust: '#11111b', mantle: '#181825', base: '#1e1e2e', surface0: '#313244', surface1: '#45475a',
  overlay0: '#6c7086', subtext0: '#a6adc8', subtext1: '#bac2de', text: '#cdd6f4',
  mauve: '#cba6f7', lavender: '#b4befe', blue: '#89b4fa', sapphire: '#74c7ec',
} as const

// ── Desktop / mobile look ───────────────────────────────────────────────
const { theme, problems } = makeColors({
  label: 'Catppuccin Mocha',
  only: 'dark',
  roles: { accent: C.mauve, danger: '#f38ba8', success: '#a6e3a1', warning: '#f9e2af', pro: C.blue },
  dark: { gray: { anchors: {
    'surface-0': C.mantle, 'surface-1': C.base, 'surface-2': '#232334', 'surface-3': '#28283a',
    'text-primary': C.text, 'text-secondary': C.subtext1, 'text-muted': C.subtext0,
  } } },
})

const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'aurora', glass: { blur: 18, tint: C.crust, opacity: 0.55 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: { backgroundColor: '#313244f0', borderColor: C.mauve, borderWidth: 1, radius: 14, paddingX: 14, paddingY: 10 },
    AssistantMessage: { backgroundColor: '#1e1e2ee6', radius: 14, paddingX: 14, paddingY: 10 },
    ToolUse: { color: C.lavender, backgroundColor: '#181825e6', radius: 8, paddingX: 8 },
    Heading: { color: C.mauve },
  },
}

// ── Terminal bits ───────────────────────────────────────────────────────
const SPINNER_WORDS = ['Ricing', 'Tiling', 'Theming', 'Tinkering', 'Brewing', 'Polishing',
  'Compiling', 'Hyprlanding', 'Configuring', 'Pondering', 'Crafting', 'Conjuring']

// Same engine word → same themed word, so it doesn't flicker within a turn.
function themedWord(word: string): string {
  let n = 0
  for (const ch of word) n = (n * 31 + ch.charCodeAt(0)) >>> 0
  return SPINNER_WORDS[n % SPINNER_WORDS.length] ?? word
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.log(unpainted)
    try {
      await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(`catppuccin-mocha: style refused, using colors + backdrop only: ${String(error)}`)
      await $.theme.set(BASE)
    }
    return next(e)
  })

  // Aurora behind the chat (desktop/mobile only)
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Svg } = $.ui.resolve(e)
    return <Svg source={AURORA} alt="A slow purple and blue aurora over a starry night" />
  })

  // Welcome header (terminal): rounded Catppuccin card
  on('ui.render', { component: 'Welcome' }, ($, e, next) => {
    if (e.surface !== 'terminal') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const p = e.props
    return (
      <Box borderStyle="round" borderColor={C.mauve} paddingX={2} paddingY={0} flexDirection="column">
        <Box flexDirection="row" gap={1}>
          <Text color={C.mauve} bold>✦ Claude Code</Text>
          <Text color={C.overlay0}>v{p.version}</Text>
        </Box>
        <Box flexDirection="row" gap={1}>
          <Text color={C.blue}>{p.model}</Text>
          <Text color={C.overlay0}>·</Text>
          <Text color={C.lavender}>{p.plan}</Text>
        </Box>
        {p.cwd ? <Text color={C.subtext0}>{p.cwd}</Text> : null}
        <Text color={C.overlay0} italic>Arch · Hyprland · Catppuccin Mocha</Text>
      </Box>
    )
  })

  // Spinner: themed words (terminal only; desktop shows real step names)
  on('ui.render', { component: 'Spinner' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.message !== null) return next(e)
    return next({ ...e, props: { ...e.props, word: themedWord(e.props.word), suffix: ' ✦' } })
  })

  // Empty prompt hint (terminal)
  on('ui.render', { component: 'Placeholder' }, ($, e, next) =>
    next({ ...e, props: { ...e.props, text: 'Ask anything ✦  (SUPER + / for desktop shortcuts)' } }))
}
