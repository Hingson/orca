import type { KeybindingOverrides } from '../../../../shared/keybindings/types'

export type BrowserManagerSettings = {
  keybindings?: KeybindingOverrides
  mobileEmulatorEnabled?: boolean
  /** Absent = inactive, so guests never claim the floating chords by default. */
  floatingWorkspaceShortcutsActive?: boolean
  /** Absent or false = strict TLS certificate verification in managed browser tabs. */
  ignoreCertificateErrors?: boolean
}
