import { create } from 'zustand'

export type GlobalSheet = 'cheat' | 'lexicon' | null

interface UiState {
  sheet: GlobalSheet
  /** Terme à mettre en avant à l'ouverture du lexique */
  focusTerm?: string
  /** Commandes du défi en cours (pour l'aide-mémoire) */
  context: readonly string[]
  open(sheet: GlobalSheet, focusTerm?: string): void
  setContext(cmds: readonly string[]): void
}

export const useUi = create<UiState>()((set) => ({
  sheet: null,
  context: [],
  open: (sheet, focusTerm) => set({ sheet, focusTerm }),
  setContext: (context) => set({ context }),
}))
