/**
 * Couche d'accès à la progression. v1 : localStorage. Point d'extension : une implémentation
 * Supabase (même interface) pourra la remplacer sans toucher aux composants.
 */
export interface ProgressData {
  version: 1
  charterAccepted: boolean
  theme: 'dark' | 'light'
  decode: boolean
  /** Commandes déjà utilisées avec succès (alimente l'aide-mémoire) */
  learned: string[]
  /** Scénarios terminés */
  completed: string[]
  /** Indices consultés : clé « scenario:objectif » → niveau max vu (1-3) */
  hints: Record<string, number>
}

export interface ProgressRepo {
  load(): ProgressData
  save(data: ProgressData): void
  reset(): void
}

export const DEFAULT_PROGRESS: ProgressData = {
  version: 1,
  charterAccepted: false,
  theme: 'dark',
  decode: true,
  learned: [],
  completed: [],
  hints: {},
}
