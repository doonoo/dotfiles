export type Changed = { path: string; mark: string; picked: boolean }

declare module 'claude-code' {
  interface PluginState {
    'quick-commands': { files: Shaped<Changed[]>; note: Shaped<string>; busy: Shaped<boolean> }
  }
}
