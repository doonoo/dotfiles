import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Change, Chat, Entry, Look, Stats, View } from '../types'
import { CHATS_PY } from './chats.js'
import { mergeChange, type Hunk } from './changes.js'
import { age, describe, firstRows, took } from './describe.js'

const PANE = 'sidebar'
const KEEP = 150          // how many activity rows to remember
const TOP_CHATS = 7       // chats shown when both halves are visible

const LOOK: Look = { accent: '#cba6f7', accent2: '#89b4fa', accent3: '#b4befe', surface: '#45475a', text: '#cdd6f4', muted: '#7f849c' }
const GREEN = '#a6e3a1', RED = '#f38ba8', YELLOW = '#f9e2af'
const NO_STATS: Stats = { model: '', effort: '', percent: 0, usd: 0, started: 0, working: false, tools: 0, steps: 0 }

const chatsAtom = atom({ plugin: 'sidebar', key: 'chats' } as const, [] as Chat[], { shape: 'chats-1' })
const currentAtom = atom({ plugin: 'sidebar', key: 'current' } as const, '', { shape: 'current-1' })
const logAtom = atom({ plugin: 'sidebar', key: 'log' } as const, [] as Entry[], { shape: 'log-1' })
const statsAtom = atom({ plugin: 'sidebar', key: 'stats' } as const, NO_STATS, { shape: 'stats-1' })
const viewAtom = atom({ plugin: 'sidebar', key: 'view' } as const, 'both' as View, { shape: 'view-1' })
const changesAtom = atom({ plugin: 'sidebar', key: 'changes' } as const, [] as Change[], { shape: 'changes-1' })
const openAtom = atom({ plugin: 'sidebar', key: 'open' } as const, '', { shape: 'open-1' })
const detailAtom = atom({ plugin: 'sidebar', key: 'detail' } as const, true as boolean, { shape: 'detail-1' })
const tickAtom = atom({ plugin: 'sidebar', key: 'tick' } as const, 0, { shape: 'tick-1' })
const lookAtom = atom({ plugin: 'sidebar', key: 'look' } as const, LOOK, { shape: 'look-1' })

const put = ($: EngineInterface, entry: Entry) =>
  update($, logAtom, log => (log.some(x => x.id === entry.id)
    ? log.map(x => (x.id === entry.id ? entry : x))
    : [...log, entry].slice(-KEEP)))

const settle = ($: EngineInterface, id: string, change: Partial<Entry>) =>
  update($, logAtom, log => log.map(x => (x.id === id ? { ...x, ...change } : x)))

async function refreshChats($: EngineInterface) {
  try {
    const id = await $.session.id()
    const ran = await $.process.run(['python3', '-I', '-c', CHATS_PY])
    if (ran.exitCode !== 0) return
    const list = JSON.parse(ran.stdout) as Chat[]
    await update($, currentAtom, () => id)
    await update($, chatsAtom, () => list)
  } catch { /* keep the list we have */ }
}

async function refreshLook($: EngineInterface) {
  try {   // follow the theme picked with /themes (knight-rice)
    const ran = await $.process.run(['sh', '-c', 'cat "$HOME/.cache/claude-rice/theme.json"'])
    const t = JSON.parse(ran.stdout) as Partial<Look>
    await update($, lookAtom, () => ({ ...LOOK, accent: t.accent ?? LOOK.accent, accent2: t.accent2 ?? LOOK.accent2,
      accent3: t.accent3 ?? LOOK.accent3, text: t.text ?? LOOK.text }))
  } catch { /* default colors */ }
}

async function refreshUsage($: EngineInterface) {
  try {
    const u = await $.session.usage()
    await update($, statsAtom, s => ({ ...s, percent: u.context.percent ?? s.percent, usd: u.cost?.usd ?? s.usd }))
  } catch { /* no figures yet */ }
}

/** After the conversation is swapped the session's values start empty: fill them again. */
async function afterSwap($: EngineInterface) {
  await update($, logAtom, () => [])
  await update($, changesAtom, () => [])
  await update($, statsAtom, () => NO_STATS)
  const view = await $.store.get('view')
  if (view === 'both' || view === 'chats' || view === 'activity' || view === 'changes') await update($, viewAtom, () => view)
  await Promise.all([refreshLook($), refreshChats($), refreshUsage($)])
}

async function openInWindow($: EngineInterface, chat: Chat) {
  if (!/^[0-9a-f-]{36}$/.test(chat.id)) return
  await $.process.run(['env', '-u', 'CLAUDECODE', '-u', 'CLAUDE_CODE_ENTRYPOINT', 'kitty', '--detach', '--class', 'claude-code',
    '--directory', chat.cwd || '.', 'fish', '-C', `claude --resume ${chat.id}`])
  $.ui.toast(`Opened in a new window: ${chat.title}`)
}

async function openChat($: EngineInterface, chat: Chat) {
  if (chat.id === await $.session.id()) { $.ui.toast('That is the chat you are in.'); return }
  if (chat.live) { $.ui.toast('That chat is already open in another window.'); return }
  const here = await $.session.cwd()
  if (chat.cwd !== here || (await read($, statsAtom)).working) return openInWindow($, chat)
  try {
    const done = await $.session.load({ id: chat.id })
    if (done.skip) $.ui.toast(done.skip)
    else await afterSwap($)      // our own session.load hook is not called for our own swap
  } catch { await openInWindow($, chat) }
}

async function toggleVerbose($: EngineInterface) {
  const row = (await $.config.list()).find(r => r.key === 'verbose')
  if (!row) { $.ui.toast('This version has no verbose setting.'); return }
  const { deny } = await $.config.set({ key: 'verbose', value: !row.value })
  $.ui.toast(deny ?? (row.value ? 'Verbose chat: off' : 'Verbose chat: on'))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'sidebar', description: 'Show the sidebar: recent chats and live activity', immediate: true })
    const started = await next(e)
    if (!e.isInteractive) return started
    void refreshLook($)
    void refreshChats($)
    void refreshUsage($)
    // Once a second while working, so the timers move
    void $.clock.every(1000, async () => {
      if ((await read($, statsAtom)).working) await update($, tickAtom, n => n + 1)
    })
    void (async () => {
      const view = await $.store.get('view')
      if (view === 'both' || view === 'chats' || view === 'activity' || view === 'changes') await update($, viewAtom, () => view)
      if (await $.store.get('closed') !== true) await $.ui.open({ id: PANE, title: 'Sidebar', backgroundColor: 'transparent' })
    })().catch(() => {})
    return started
  })

  on('command.run', { command: 'sidebar' }, async $ => {
    await $.store.set('closed', false)
    void refreshLook($)
    void refreshChats($)
    await $.ui.open({ id: PANE, title: 'Sidebar', focus: true, backgroundColor: 'transparent' })
    return { text: 'Sidebar opened.' }
  })

  // Closing it with the mouse or keyboard keeps it closed until /sidebar
  on('ui.close', { id: PANE }, async ($, e, next) => {
    if (JSON.stringify(e.origin ?? '').includes('person')) await $.store.set('closed', true)
    return next(e)
  })

  on('session.load', async ($, e, next) => {
    const done = await next(e)
    if (!done.skip) void afterSwap($)
    return done
  })

  // ── What is happening ────────────────────────────────────────────────
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      const now = Date.now()
      await update($, statsAtom, s => ({ ...s, started: now, working: true, tools: 0, steps: 0 }))
      await put($, { id: `p-${e.turnId}`, kind: 'prompt', at: now, title: 'You asked', detail: e.text || '(continuing)', out: '', status: 'ok', ms: 0, agent: false })
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const agent = e.agentId !== undefined
    if (!agent) await update($, statsAtom, s => ({ ...s, model: e.model, effort: String(e.effort ?? ''), steps: s.steps + 1 }))
    const parts = new Map<string, { entry: Entry; drawn: number }>()
    const stream = next(e)[Symbol.asyncIterator]()
    try {
      for (;;) {
        const step = await stream.next()
        if (step.done) return step.value
        const c = step.value
        if ((c.kind === 'thinking' || c.kind === 'text') && c.text) {
          const id = `${c.kind}-${e.turnId}-${e.agentId ?? ''}-${e.index}-${c.index}`
          const now = Date.now()
          let part = parts.get(id)
          if (!part) {
            part = { drawn: 0, entry: { id, kind: c.kind === 'thinking' ? 'think' : 'say', at: now, title: c.kind === 'thinking' ? 'Thinking' : 'Writing to you', detail: '', out: '', status: 'run', ms: 0, agent } }
            parts.set(id, part)
          }
          part.entry = { ...part.entry, detail: (part.entry.detail + c.text).slice(-2000), ms: now - part.entry.at }
          if (now - part.drawn > 300) { part.drawn = now; await put($, part.entry) }
        }
        yield c
      }
    } finally {
      for (const { entry } of parts.values()) await put($, { ...entry, status: 'ok' })
      if (!agent) void refreshUsage($)
    }
  })

  on('tool.call', async ($, e, next) => {
    const at = Date.now()
    const id = `t-${e.tool_use_id ?? at}`
    const { title, detail } = describe(e as unknown as Record<string, unknown>)
    await put($, { id, kind: 'tool', at, title, detail, out: '', status: 'run', ms: 0, agent: e.agentId !== undefined })
    if (e.agentId === undefined) await update($, statsAtom, s => ({ ...s, tools: s.tools + 1 }))
    try {
      const ran = await next(e)
      const r = ran as { deny?: string; text?: unknown; isError?: boolean }
      if (r.deny === undefined && !r.isError && (e.tool === 'Edit' || e.tool === 'Write')) {
        const made = (ran as { result?: { structuredPatch?: Hunk[]; originalFile?: string | null; content?: string } }).result
        const path = String((e as unknown as { file_path?: unknown }).file_path ?? '')
        if (made && path) await update($, changesAtom, list => mergeChange(list, path, made, Date.now()))
      }
      const out = r.deny ?? (typeof r.text === 'string' ? r.text : '')
      await settle($, id, { status: r.deny !== undefined || r.isError ? 'err' : 'ok', out: out.slice(0, 3000), ms: Date.now() - at })
      return ran
    } catch (error) {
      await settle($, id, { status: 'err', out: 'Stopped', ms: Date.now() - at })
      throw error
    }
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) {
      const now = Date.now()
      const s = await read($, statsAtom)
      await update($, statsAtom, x => ({ ...x, working: false }))
      await update($, logAtom, log => log.map(x => (x.status === 'run' ? { ...x, status: 'ok' as const } : x)))
      const why = { answer: 'Finished', aborted: 'Stopped by you', refusal: 'Declined', error: 'Ended with an error' }[e.reason]
      await put($, { id: `e-${e.turnId}`, kind: 'end', at: now, title: why, detail: `${took(now - s.started)} · ${s.tools} tool calls · ${s.steps} model requests`, out: '', status: e.reason === 'answer' ? 'ok' : 'err', ms: 0, agent: false })
      void refreshChats($)
      void refreshUsage($)
    }
    return done
  })

  // ── Drawing ──────────────────────────────────────────────────────────
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Code } = $.ui.resolve(e)
    const changes = await read($, changesAtom)
    const opened = await read($, openAtom)
    const [chats, current, log, stats, view, full, look] = [
      await read($, chatsAtom), await read($, currentAtom), await read($, logAtom), await read($, statsAtom),
      await read($, viewAtom), await read($, detailAtom), await read($, lookAtom)]
    await read($, tickAtom)
    const now = Date.now()
    const width = Math.max(20, e.props.bodyColumns - 2)
    const setView = (v: View) => async () => { await update($, viewAtom, () => v); await $.store.set('view', v) }
    const tab = (key: string, v: View, label: string) => (
      <Button key={`view-${v}`} plain hotkey={key} onPress={setView(v)}>
        <Text color={view === v ? look.accent : look.muted} bold={view === v}>{label}</Text>
      </Button>
    )
    const rule = (label: string) => (
      <Text wrap="clip" color={look.surface}>── <Text color={look.accent} bold>{label}</Text> {'─'.repeat(Math.max(0, width - label.length - 4))}</Text>
    )

    const filled = Math.round(Math.min(100, stats.percent) / 10)
    const header = (
      <Box flexDirection="column">
        <Box flexDirection="row" gap={2}>{tab('1', 'both', 'Both')}{tab('2', 'chats', 'Chats')}{tab('3', 'activity', 'Activity')}{tab('4', 'changes', changes.length ? `Changes ${changes.length}` : 'Changes')}</Box>
        <Text wrap="truncate-end">
          <Text color={stats.working ? YELLOW : GREEN}>{stats.working ? '● working ' + took(now - stats.started) : '● ready'}</Text>
          {stats.model ? <Text color={look.muted}>{`  ${stats.model.replace(/^claude-/, '')}${stats.effort ? ' · ' + stats.effort : ''}`}</Text> : null}
        </Text>
        <Text wrap="truncate-end">
          <Text color={look.muted}>context </Text>
          <Text color={stats.percent > 80 ? RED : look.accent2}>{'━'.repeat(filled)}</Text>
          <Text color={look.surface}>{'━'.repeat(10 - filled)}</Text>
          <Text color={look.muted}>{` ${stats.percent}%  ·  about $${stats.usd.toFixed(2)}`}</Text>
        </Text>
      </Box>
    )

    const chatRow = (c: Chat) => {
      const here = c.id === current
      const when = c.live && !here ? 'open' : age(c.time, now)
      const folder = c.cwd.split('/').slice(-1)[0] ?? ''
      const room = Math.max(8, width - when.length - 4)
      const title = c.title.length > room ? c.title.slice(0, room - 1) + '…' : c.title.padEnd(room)
      return (
        <Box flexDirection="column">
          <Button key={`chat-${c.id}`} plain onPress={() => openChat($, c)}>
            <Text color={here ? look.accent : c.live ? GREEN : look.muted}>{here ? '▸ ' : c.live ? '● ' : '  '}</Text>
            <Text color={here ? look.accent : look.text} bold={here}>{title}</Text>
            <Text color={c.live && !here ? GREEN : look.muted}>{` ${when}`}</Text>
          </Button>
          {view === 'chats' ? <Text wrap="truncate-end" color={look.muted}>{`    ${folder} · ${c.last || c.title}`}</Text> : null}
        </Box>
      )
    }
    const chatRows = view === 'chats' ? chats : chats.slice(0, TOP_CHATS)
    const chatActions = (
      <Box flexDirection="row" gap={2}>
        <Button key="refresh" plain hotkey="r" dimColor onPress={() => refreshChats($)}>refresh</Button>
        {view === 'both' && chats.length > TOP_CHATS
          ? <Button key="all" plain hotkey="a" dimColor onPress={setView('chats')}>{`all ${chats.length} chats`}</Button> : null}
      </Box>
    )

    const icon = (x: Entry): [string, string] =>
      x.status === 'err' ? ['✗', RED]
        : x.kind === 'prompt' ? ['❯', look.accent]
          : x.kind === 'think' ? ['✻', look.accent3]
            : x.kind === 'say' ? ['✎', look.accent2]
              : x.kind === 'end' ? ['■', GREEN]
                : x.status === 'run' ? ['●', YELLOW] : ['✓', GREEN]
    const entryRow = (x: Entry) => {
      const [mark, color] = icon(x)
      const pad = x.agent ? 2 : 0
      const time = x.status === 'run' ? took(now - x.at) : x.ms ? took(x.ms) : ''
      const rows = full ? (x.status === 'run' ? 10 : 5) : 1
      const flow = x.kind === 'think' || x.kind === 'say'   // live text: show its newest part
      const wide = width - pad - 3
      const detail = flow
        ? [x.detail.replace(/\s+/g, ' ').slice(-(wide * rows)).trim()]
        : firstRows(x.detail, rows, x.kind === 'prompt' ? wide * 4 : wide * 2)
      return (
        <Box key={x.id} flexDirection="column" paddingLeft={pad}>
          <Text wrap="truncate-end">
            <Text color={color} bold>{mark} </Text>
            <Text color={look.text} bold={x.status === 'run'}>{x.agent ? `agent · ${x.title}` : x.title}</Text>
            {time ? <Text color={x.status === 'run' ? YELLOW : look.muted}>{`  ${time}`}</Text> : null}
          </Text>
          <Box flexDirection="column" paddingLeft={2}>
            {detail.filter(Boolean).map(l => <Text color={look.muted} {...(flow ? {} : { wrap: 'wrap' as const })}>{l}</Text>)}
            {full || x.status === 'err'
              ? firstRows(x.out, x.status === 'err' ? 8 : 5, wide - 2).map(l => <Text wrap="truncate-end" color={x.status === 'err' ? RED : look.accent3}>{`│ ${l}`}</Text>)
              : null}
          </Box>
        </Box>
      )
    }
    const activity = [...log].reverse()
    const changeRow = (c: Change) => {
      const name = c.path.split('/').pop() ?? c.path
      const folder = c.path.slice(0, -name.length - 1)
      const isOpen = opened === c.path
      return (
        <Box flexDirection="column">
          <Button key={`change-${c.path}`} plain onPress={() => update($, openAtom, was => (was === c.path ? '' : c.path))}>
            <Text color={look.accent}>{isOpen ? '▾ ' : '▸ '}</Text>
            <Text color={look.text} bold={isOpen}>{name}</Text>
            {c.isNew ? <Text color={look.accent2}>{'  new'}</Text> : null}
            <Text color={GREEN}>{`  +${c.added}`}</Text>
            <Text color={RED}>{` -${c.removed}`}</Text>
            <Text color={look.muted}>{`  ${age(c.at, now)}`}</Text>
          </Button>
          <Text wrap="truncate-start" color={look.muted}>{`  ${folder}`}</Text>
          {isOpen && c.patch ? <Code format="diff" path={c.path} source={c.patch} /> : null}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" paddingX={1} gap={1}>
        {header}
        {view === 'both' ? (
          <Box flexDirection="column">
            {rule('Recent chats')}
            {chatRows.length ? chatRows.map(chatRow) : <Text color={look.muted}>Loading…</Text>}
            {chatActions}
          </Box>
        ) : null}
        {rule(view === 'changes' ? `Files Claude changed (${changes.length})` : view === 'chats' ? `All chats (${chats.length})` : 'Live activity, newest first')}
        <Box flexDirection="column" overflowY="scroll">
          {view === 'chats'
            ? chatRows.map(chatRow)
            : view === 'changes'
              ? changes.length
                ? changes.map(changeRow)
                : <Text color={look.muted}>No files changed yet in this chat.</Text>
            : activity.length ? activity.map(entryRow) : <Text color={look.muted}>Nothing yet. Ask Claude something.</Text>}
        </Box>
        {view === 'changes' ? <Text color={look.muted}>Click a file to see what changed. Files changed by a command are not listed.</Text> : null}
        <Box flexDirection="row" gap={2}>
          {view === 'chats' ? <Button key="refresh" plain hotkey="r" dimColor onPress={() => refreshChats($)}>refresh</Button>
            : <Button key="detail" plain hotkey="d" dimColor onPress={() => update($, detailAtom, d => !d)}>{full ? 'less detail' : 'more detail'}</Button>}
          <Button key="verbose" plain hotkey="v" dimColor onPress={() => toggleVerbose($)}>verbose chat</Button>
        </Box>
      </Box>
    )
  })
}
