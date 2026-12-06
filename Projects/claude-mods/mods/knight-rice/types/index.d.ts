export type Info = { user: string; folder: string; branch: string }

declare module 'claude-code' {
  interface PluginState {
    'knight-rice': { theme: Shaped<string>; info: Shaped<Info> }
  }
}
