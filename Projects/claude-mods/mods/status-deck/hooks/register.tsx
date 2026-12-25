import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Limit, Look, Part, Song } from '../types'
import { TIPS } from './tips.js'

const LOOK: Look = { accent: '#cba6f7', accent2: '#89b4fa', accent3: '#b4befe', text: '#cdd6f4', muted: '#7f849c', surface: '#45475a' }
const limitsAtom = atom({ plugin: 'status-deck', key: 'limits' } as const, [] as Limit[], { shape: 'limits-1' })
const songAtom = atom({ plugin: 'status-deck', key: 'song' } as const, null as Song | null, { shape: 'song-1' })
const tipAtom = atom({ plugin: 'status-deck', key: 'tip' } as const, 0, { shape: 'tip-1' })
const hiddenAtom = atom({ plugin: 'status-deck', key: 'hidden' } as const, [] as Part[], { shape: 'hidden-1' })
const lookAtom = atom({ plugin: 'status-deck', key: 'look' } as const, LOOK, { shape: 'look-1' })

const PARTS: readonly Part[] = ['usage', 'music', 'tips']
const NAMES: Record<string, string> = { five_hour: '5-hour', seven_day: 'week', spend_limit: 'spending' }

export function until(resets: number, now: number): string {
  const m = Math.max(0, Math.round((resets - now) / 60000))
  if (m < 60) return `${m}m`
  if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`
  return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`
}

async function refreshUsage($: EngineInterface) {
  try {
    const { rateLimits } = await $.session.usage()
    if (!rateLimits.length) return
    await update($, limitsAtom, () => rateLimits.map(l => ({ kind: l.kind, used: Math.round(l.percentUsed), resets: l.resetsAt ? Date.parse(l.resetsAt) : 0 })))
  } catch { /* no figures yet */ }
}

async function refreshSong($: EngineInterface) {
  try {
    const hidden = await read($, hiddenAtom)
    const ran = hidden.includes('music') ? null : await $.process.run(['playerctl', 'metadata', '--format', '{{status}}\t{{title}}\t{{artist}}'])
    const [status = '', title = '', artist = ''] = ran?.exitCode === 0 ? ran.stdout.trim().split('\t') : []
    const song: Song | null = title && status !== 'Stopped' ? { title, artist, playing: status === 'Playing' } : null
    if (JSON.stringify(song) !== JSON.stringify(await read($, songAtom))) await update($, songAtom, () => song)
  } catch { /* no player */ }
}

async function refreshLook($: EngineInterface) {
  try {   // follow the theme picked with /themes (knight-rice)
    const t = JSON.parse((await $.process.run(['sh', '-c', 'cat "$HOME/.cache/claude-rice/theme.json"'])).stdout) as Partial<Look>
    const now: Look = { ...LOOK, accent: t.accent ?? LOOK.accent, accent2: t.accent2 ?? LOOK.accent2, accent3: t.accent3 ?? LOOK.accent3, text: t.text ?? LOOK.text }
    if (JSON.stringify(now) !== JSON.stringify(await read($, lookAtom))) await update($, lookAtom, () => now)
  } catch { /* default colors */ }
}

async function fill($: EngineInterface) {
  const kept = await $.store.get('hidden')
  if (Array.isArray(kept)) await update($, hiddenAtom, () => PARTS.filter(p => kept.includes(p)))
  await update($, tipAtom, () => Math.floor(Math.random() * TIPS.length))
  await Promise.all([refreshUsage($), refreshSong($), refreshLook($)])
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'deck', description: 'Show or hide parts of the line above the prompt: usage, music, tips', argumentHint: 'usage | music | tips', immediate: true })
    const started = await next(e)
    if (e.isInteractive) {
      void fill($).catch(() => {})
      void $.clock.every(5000, () => { void refreshSong($) })
      void $.clock.every(60000, () => { void refreshUsage($); void refreshLook($) })
    }
    return started
  })

  on('session.load', async ($, e, next) => {
    const done = await next(e)
    if (!done.skip) void fill($).catch(() => {})
    return done
  })

  on('command.run', { command: 'deck' }, async ($, e) => {
    const part = PARTS.find(p => p === e.args.trim())
    if (part) {
      await update($, hiddenAtom, h => (h.includes(part) ? h.filter(p => p !== part) : [...h, part]))
      await $.store.set('hidden', await read($, hiddenAtom))
      void refreshSong($)
    }
    const hidden = await read($, hiddenAtom)
    return { text: PARTS.map(p => `${hidden.includes(p) ? '○ off' : '● on '}  ${p}`).join('\n') + '\nSwitch one with /deck usage, /deck music or /deck tips' }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await update($, tipAtom, n => (n + 1 + Math.floor(Math.random() * (TIPS.length - 1))) % TIPS.length)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) void refreshUsage($)
    return done
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || e.props.isCollapsed) return next(e)
    const { Box, Text, Button } = $.ui.resolve(e)
    const [limits, song, tip, hidden, look] = [await read($, limitsAtom), await read($, songAtom), await read($, tipAtom), await read($, hiddenAtom), await read($, lookAtom)]
    const usage = hidden.includes('usage') ? [] : limits
    const music = hidden.includes('music') ? null : song
    const teach = !hidden.includes('tips') && e.props.isWorking ? TIPS[tip % TIPS.length] : undefined
    if (!usage.length && !music && !teach) return next(e)
    const now = Date.now()
    const control = (cmd: string) => async () => { await $.process.run(['playerctl', cmd]); await $.clock.sleep(300); await refreshSong($) }
    const room = Math.max(12, Math.min(60, e.props.bodyColumns - 20))
    const name = music ? `${music.title}${music.artist ? ` · ${music.artist}` : ''}` : ''
    return (
      <Box flexDirection="column">
        {usage.length ? (
          <Text wrap="truncate-end">
            {usage.map((l, i) => {
              const n = Math.min(8, Math.round(l.used / 12.5))
              return (
                <Text>
                  <Text color={look.muted}>{`${i ? '    ' : ''}${NAMES[l.kind] ?? l.kind} `}</Text>
                  <Text color={l.used >= 90 ? '#f38ba8' : l.used >= 70 ? '#f9e2af' : look.accent}>{'━'.repeat(n)}</Text>
                  <Text color={look.surface}>{'━'.repeat(8 - n)}</Text>
                  <Text color={look.text}>{` ${Math.max(0, 100 - l.used)}% left`}</Text>
                  {l.resets > now ? <Text color={look.muted}>{` (resets in ${until(l.resets, now)})`}</Text> : null}
                </Text>
              )
            })}
          </Text>
        ) : null}
        {music ? (
          <Box flexDirection="row" gap={2}>
            <Text wrap="truncate-end" color={music.playing ? look.accent2 : look.muted}>{`♪ ${name.length > room ? name.slice(0, room - 1) + '…' : name}`}</Text>
            <Button key="toggle" plain onPress={control('play-pause')}>{music.playing ? 'pause' : 'play'}</Button>
            <Button key="skip" plain onPress={control('next')}>skip</Button>
          </Box>
        ) : null}
        {teach ? <Text wrap="truncate-end"><Text color={look.muted}>Neovim: </Text><Text color={look.accent} bold>{teach[0]}</Text><Text color={look.accent3}>{`  ${teach[1]}`}</Text></Text> : null}
      </Box>
    )
  })
}
