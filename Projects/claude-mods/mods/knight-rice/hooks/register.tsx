import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Info, Mood } from '../types'
import { makeColors } from './make-colors.js'
import { aurora, buildScene, knight, type Face, type Grid } from './scene.js'
import { DEFAULT_THEME, SCENES, THEMES, kittyConf, themeById, type Scene, type Theme } from './themes.js'

const PANE = 'knight-themes'
const themeAtom = atom({ plugin: 'knight-rice', key: 'theme' } as const, DEFAULT_THEME, { shape: 'theme-1' })
const infoAtom = atom({ plugin: 'knight-rice', key: 'info' } as const,
  { user: '', folder: '', branch: '' } as Info, { shape: 'info-1' })

const moodAtom = atom({ plugin: 'knight-rice', key: 'mood' } as const, { kind: 'watch', at: 0 } as Mood, { shape: 'mood-1' })
const blinkAtom = atom({ plugin: 'knight-rice', key: 'blink' } as const, 0, { shape: 'blink-1' })
const sceneAtom = atom({ plugin: 'knight-rice', key: 'scene' } as const, '', { shape: 'scene-1' })   // '' = the theme's own

const SAYS: Record<Mood['kind'], string> = { watch: 'on watch', work: 'on a mission…', win: 'quest complete!', hurt: 'ouch, that failed', sleep: 'zzz… wake me when needed' }
const SLEEPY = 10 * 60_000, SHORT = 6000   // nap after 10 quiet minutes; cheer or wince for 6 seconds

const feel = ($: EngineInterface, kind: Mood['kind']) => update($, moodAtom, () => ({ kind, at: Date.now() }))
const faceOf = (mood: Mood, blink: number): Face =>
  mood.kind === 'work' ? (['watch', 'left', 'watch', 'right'] as const)[blink % 4]! : mood.kind

async function pickScene($: EngineInterface, scene: string) {
  await update($, sceneAtom, () => scene)
  await $.store.set('scene', scene)
}
/** The theme, with the scene the person picked instead of its own. */
async function dressed($: EngineInterface): Promise<Theme> {
  const t = themeById(await read($, themeAtom)), scene = await read($, sceneAtom)
  return SCENES.includes(scene as Scene) ? { ...t, scene: scene as Scene } : t
}

const SPINNER_WORDS = ['Ricing', 'Tiling', 'Theming', 'Forging', 'Polishing', 'Sharpening',
  'Compiling', 'Hyprlanding', 'Questing', 'Pondering', 'Crafting', 'Guarding']
function themedWord(word: string): string {
  let n = 0
  for (const c of word) n = (n * 31 + c.charCodeAt(0)) >>> 0
  return SPINNER_WORDS[n % SPINNER_WORDS.length] ?? word
}
function greeting(): string {
  const h = new Date().getHours()
  return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

function desktopLook(t: Theme): ThemeSetArgs {
  const { theme } = makeColors({
    label: t.name, only: 'dark',
    roles: { accent: t.accent, danger: t.ansi[1]!, success: t.ansi[2]!, warning: t.ansi[3]!, pro: t.accent2 },
    dark: { gray: { anchors: { 'surface-0': t.crust, 'surface-1': t.bg, 'text-primary': t.fg, 'text-muted': t.muted } } },
  })
  return { colors: theme, backdrop: { scene: 'knight-aurora', glass: { blur: 18, tint: t.crust, opacity: 0.55 } } }
}

let busy = false   // a turn is running

// Scene cache: rebuilding the grid each frame would be wasteful.
let sceneKey = ''
let sceneGrid: Grid = []

async function applyTheme($: EngineInterface, id: string, everywhere: boolean) {
  const t = themeById(id)
  await update($, themeAtom, () => t.id)
  const home = (await $.process.run(['sh', '-c', 'printf %s "$HOME"'])).stdout
  // Status line colors
  await $.fs.write(`${home}/.cache/claude-rice/theme.json`, JSON.stringify({
    name: t.name, accent: t.accent, accent2: t.accent2, accent3: t.accent3,
    surface: t.surface, crust: t.crust, text: t.fg, muted: t.muted,
  }) + '\n')
  if (everywhere) {
    await $.store.set('theme', t.id)   // so new windows start with it too
    await $.fs.write(`${home}/.config/kitty/current-theme.conf`, kittyConf(t))
    await $.process.run(['pkill', '-USR1', '-x', 'kitty'])   // kitty reloads its config
  }
  try { await $.theme.set(desktopLook(t)) } catch { /* desktop only */ }
}

async function loadInfo($: EngineInterface) {
  const run = async (argv: string[]) => (await $.process.run(argv)).stdout.trim()
  const user = await run(['id', '-un'])
  const pwd = await run(['pwd'])
  const home = await run(['sh', '-c', 'printf %s "$HOME"'])
  let branch = await run(['git', 'branch', '--show-current']).catch(() => '')
  if (!branch && pwd === home) branch = 'dotfiles'
  await update($, infoAtom, () => ({
    user: user.charAt(0).toUpperCase() + user.slice(1),
    folder: pwd === home ? '~' : pwd.replace(home, '~'),
    branch,
  }))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'themes', description: 'Pick a theme for Claude Code, the status line and kitty' })
    await loadInfo($)
    const kept = await $.store.get('theme'), scene = await $.store.get('scene')
    if (typeof scene === 'string') await update($, sceneAtom, () => scene)
    await applyTheme($, typeof kept === 'string' ? kept : await read($, themeAtom), false)
    await $.command.register({ name: 'scene', description: "Change the scenery behind the chat", argumentHint: `${SCENES.join(' | ')} | auto`, immediate: true })
    await feel($, 'watch')
    if (e.isInteractive) void $.clock.every(1500, async () => {
      const mood = await read($, moodAtom), quiet = Date.now() - mood.at
      if (mood.kind === 'work') await update($, blinkAtom, n => (n + 1) % 4)
      else if (mood.kind === 'win' && quiet > SHORT) await feel($, 'watch')
      else if (mood.kind === 'watch' && quiet > SLEEPY) await feel($, 'sleep')
      else if (mood.kind === 'hurt' && quiet > SHORT) await feel($, busy ? 'work' : 'watch')
    })
    return next(e)
  })

  // ── The knight reacts ────────────────────────────────────────────────
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) { busy = true; await feel($, 'work') }
    return next(e)
  })
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    const r = ran as { deny?: string; isError?: boolean }
    if (e.agentId === undefined && (r.deny !== undefined || r.isError)) await feel($, 'hurt')
    return ran
  })
  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) { busy = false; await feel($, e.reason === 'answer' ? 'win' : e.reason === 'aborted' ? 'watch' : 'hurt') }
    return done
  })

  on('command.run', { command: 'scene' }, async ($, e) => {
    const want = e.args.trim()
    if (want === 'auto' || SCENES.includes(want as Scene)) { await pickScene($, want === 'auto' ? '' : want); return { text: `Scene: ${want}` } }
    return { text: `Pick one: ${SCENES.map(s => `/scene ${s}`).join(', ')}, or /scene auto to follow the theme.` }
  })

  // Switching chats empties the session's values: fill the greeting in again
  on('session.load', async ($, e, next) => {
    const theme = await read($, themeAtom), scene = await read($, sceneAtom)
    const done = await next(e)
    if (!done.skip) { await update($, themeAtom, () => theme); await update($, sceneAtom, () => scene); await feel($, 'watch'); await loadInfo($) }
    return done
  })

  on('command.run', { command: 'themes' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Themes', focus: true, closeOnEscape: true })
    return { text: 'Theme picker opened.' }
  })

  // ── Theme picker pane ────────────────────────────────────────────────
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const cur = themeById(await read($, themeAtom))
    const picked = await read($, sceneAtom)
    return (
      <Box flexDirection="column" paddingX={1} gap={1}>
        <Box flexDirection="column">
          <Text color={cur.accent} bold>◆ Themes · {THEMES.length} · now {cur.name}</Text>
          <Text color={cur.muted}>↑↓ move · Enter apply to Claude Code, status line and kitty · Esc close</Text>
        </Box>
        <Box flexDirection="column" borderStyle="round" borderColor={cur.surface} paddingX={1}>
          <Text color={cur.fg}>❯ git push origin main</Text>
          <Box flexDirection="row" gap={1}>
            <Text backgroundColor={cur.accent} color={cur.crust} bold> ✦ claude </Text>
            <Text color={cur.accent2}> main</Text>
            <Text color={cur.muted}>·</Text>
            <Text color={cur.accent3}>━━━━━━━━ 42%</Text>
          </Box>
          <Text><Text color={cur.fg}>Plain text, </Text><Text color={cur.muted}>muted, </Text><Text color={cur.ansi[3]}>warning, </Text><Text color={cur.ansi[1]}>error</Text></Text>
          <Text color={cur.muted}>✦ {cur.scene} pixel scene behind the chat</Text>
        </Box>
        <Box flexDirection="column">
          {THEMES.map((t, i) => (
            <Button key={t.id} hotkey={String(i + 1)} onPress={async () => { await applyTheme($, t.id, true); $.ui.toast(`Theme: ${t.name}`) }} {...(t.id === cur.id ? { autoFocus: true as const } : {})}>
              <Text>
                {[t.accent, t.accent2, t.accent3, t.ansi[2]!, t.ansi[3]!, t.ansi[1]!].map(c => <Text color={c}>●</Text>)}
                <Text color={t.id === cur.id ? cur.accent : cur.fg} bold={t.id === cur.id}>  {t.name}</Text>
                <Text color={cur.muted}>  {t.scene}{t.id === cur.id ? '  ✓' : ''}</Text>
              </Text>
            </Button>
          ))}
        </Box>
        <Box flexDirection="row" gap={1}>
          <Text color={cur.muted}>Scene</Text>
          {['', ...SCENES].map(s => (
            <Button key={`scene-${s || 'auto'}`} plain onPress={() => pickScene($, s)}>
              <Text color={s === picked ? cur.accent : cur.fg} bold={s === picked}>{s || 'auto'}</Text>
            </Button>
          ))}
        </Box>
      </Box>
    )
  })

  // ── Mascot + info band above the prompt ──────────────────────────────
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const t = await dressed($)
    const mood = await read($, moodAtom), blink = await read($, blinkAtom)
    const info = await read($, infoAtom)
    const head = (
      <Text>
        <Text color={t.accent} bold>✦ {greeting()}, {info.user}</Text>
        <Text color={t.muted}> · {info.folder}</Text>
      </Text>
    )
    if (e.props.isCollapsed || e.props.maxRows < 5) return <Box>{head}</Box>
    return (
      <Box flexDirection="row" gap={2}>
        <Box flexDirection="column">
          {knight(t, faceOf(mood, blink)).map(row => (
            <Box flexDirection="row">
              {row.map(c => <Text color={c.fg} backgroundColor={c.bg}>{c.ch}</Text>)}
            </Box>
          ))}
        </Box>
        <Box flexDirection="column" justifyContent="center">
          {head}
          <Text><Text color={t.muted}>focus  </Text><Text color={t.accent2}>{info.folder}{info.branch ? ` / ${info.branch}` : ''}</Text></Text>
          <Text><Text color={t.muted}>mood   </Text><Text color={t.accent3}>{t.name}</Text><Text color={t.muted}>  ·  /themes to change</Text></Text>
          <Text color={t.muted}>— ◆ {t.scene} — {SAYS[mood.kind]} —</Text>
        </Box>
      </Box>
    )
  })

  // ── Pixel scene behind the chat (terminal fullscreen layout) ─────────
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const t = await dressed($)
    const key = `${t.id}:${t.scene}:${e.props.columns}x${e.props.rows}`
    if (key !== sceneKey) { sceneGrid = buildScene(t, e.props.columns, e.props.rows); sceneKey = key }
    return (
      <Box flexDirection="column" width={e.props.columns} height={e.props.rows}>
        {sceneGrid.map(row => (
          <Text wrap="clip">{row.map(r => r.color ? <Text color={r.color}>{r.text}</Text> : r.text)}</Text>
        ))}
      </Box>
    )
  })

  // ── Desktop backdrop ─────────────────────────────────────────────────
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Svg } = $.ui.resolve(e)
    return <Svg source={aurora(themeById(await read($, themeAtom)))} alt="A slow aurora in the theme's colors" />
  })

  // ── Welcome card, spinner, prompt hint ───────────────────────────────
  on('ui.render', { component: 'Welcome' }, async ($, e, next) => {
    if (e.surface !== 'terminal') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const t = themeById(await read($, themeAtom))
    const p = e.props
    return (
      <Box borderStyle="round" borderColor={t.accent} paddingX={2} flexDirection="column">
        <Text><Text color={t.accent} bold>✦ Claude Code</Text><Text color={t.muted}> v{p.version}</Text></Text>
        <Text><Text color={t.accent2}>{p.model}</Text><Text color={t.muted}> · </Text><Text color={t.accent3}>{p.plan}</Text></Text>
        {p.cwd ? <Text color={t.muted}>{p.cwd}</Text> : null}
      </Box>
    )
  })

  on('ui.render', { component: 'Spinner' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.message !== null) return next(e)
    return next({ ...e, props: { ...e.props, word: themedWord(e.props.word), suffix: ' ✦' } })
  })

  on('ui.render', { component: 'Placeholder' }, ($, e, next) =>
    next({ ...e, props: { ...e.props, text: 'Ask anything ✦  (/themes to restyle)' } }))
}
