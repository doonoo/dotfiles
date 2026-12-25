export type Chat = {
  id: string; title: string; last: string; cwd: string
  time: number; mb: number; live: boolean
}
export type Entry = {
  id: string
  kind: 'prompt' | 'think' | 'say' | 'tool' | 'end'
  at: number
  title: string
  detail: string
  out: string
  status: 'run' | 'ok' | 'err'
  ms: number
  agent: boolean
}
export type Stats = {
  model: string; effort: string; percent: number; usd: number
  started: number; working: boolean; tools: number; steps: number
}
export type View = 'both' | 'chats' | 'activity' | 'changes'
export type Change = { path: string; added: number; removed: number; isNew: boolean; at: number; patch: string }
export type Look = { accent: string; accent2: string; accent3: string; surface: string; text: string; muted: string }

declare module 'claude-code' {
  interface PluginState {
    sidebar: {
      chats: Shaped<Chat[]>
      current: Shaped<string>
      log: Shaped<Entry[]>
      stats: Shaped<Stats>
      view: Shaped<View>
      changes: Shaped<Change[]>
      open: Shaped<string>
      detail: Shaped<boolean>
      tick: Shaped<number>
      look: Shaped<Look>
    }
  }
}
