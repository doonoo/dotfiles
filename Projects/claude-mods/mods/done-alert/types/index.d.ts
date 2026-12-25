export type Millis = number

declare module 'claude-code' {
  interface PluginState {
    'done-alert': { started: Shaped<Millis> }
  }
}
