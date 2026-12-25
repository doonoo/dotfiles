export type Command = string

declare module 'claude-code' {
  interface PluginState {
    guardian: { last: Shaped<Command> }
  }
}
