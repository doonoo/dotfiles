export type Limit = { kind: string; used: number; resets: number }
export type Song = { title: string; artist: string; playing: boolean }
export type Look = { accent: string; accent2: string; accent3: string; text: string; muted: string; surface: string }
export type Part = 'usage' | 'music' | 'tips'

declare module 'claude-code' {
  interface PluginState {
    'status-deck': {
      limits: Shaped<Limit[]>
      song: Shaped<Song | null>
      tip: Shaped<number>
      hidden: Shaped<Part[]>
      look: Shaped<Look>
    }
  }
}
