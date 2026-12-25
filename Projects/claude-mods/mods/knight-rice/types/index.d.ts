export type Mood = { kind: 'watch' | 'work' | 'win' | 'hurt' | 'sleep'; at: number }
export type Info = { user: string; folder: string; branch: string }

declare module 'claude-code' {
  interface PluginState {
    'knight-rice': { theme: Shaped<string>; info: Shaped<Info>; mood: Shaped<Mood>; blink: Shaped<number>; scene: Shaped<string> }
  }
}
