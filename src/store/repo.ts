/**
 * Couche d'accès à la progression. Source rapide : localStorage (quand le cadre l'autorise).
 * Source durable : le compte Claude de l'élève, via la capacité « db » de l'artefact
 * (voir cloudSync.ts). Les composants ne parlent qu'au store, jamais à ces sources.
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
  /** Lignes tapées dans chaque labo en cours, pour reprendre là où on s'était arrêté */
  labs: Record<string, string[]>
}

export interface ProgressRepo {
  load(): ProgressData
  save(data: ProgressData): void
  reset(): void
}

/** Au-delà, on garde les dernières lignes : un labo se termine bien avant. */
export const MAX_LAB_LINES = 400

export const DEFAULT_PROGRESS: ProgressData = {
  version: 1,
  charterAccepted: false,
  theme: 'dark',
  decode: true,
  learned: [],
  completed: [],
  hints: {},
  labs: {},
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

/** Remet d'aplomb une sauvegarde venue d'ailleurs (ancienne version, autre appareil, données abîmées). */
export function migrate(raw: unknown): ProgressData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PROGRESS, hints: {}, labs: {} }
  const r = raw as Record<string, unknown>
  const hints: Record<string, number> = {}
  if (r.hints && typeof r.hints === 'object')
    for (const [k, v] of Object.entries(r.hints)) if (typeof v === 'number' && v >= 1 && v <= 3) hints[k] = v
  const labs: Record<string, string[]> = {}
  if (r.labs && typeof r.labs === 'object')
    for (const [k, v] of Object.entries(r.labs)) {
      const lines = strings(v).slice(-MAX_LAB_LINES)
      if (lines.length) labs[k] = lines
    }
  return {
    version: 1,
    charterAccepted: r.charterAccepted === true,
    theme: r.theme === 'light' ? 'light' : 'dark',
    decode: r.decode !== false,
    learned: strings(r.learned),
    completed: strings(r.completed),
    hints,
    labs,
  }
}

/**
 * Fusionne deux sauvegardes (cet appareil + le compte) sans rien perdre :
 * union des acquis, indice le plus avancé, labo le plus avancé. Les réglages
 * (thème, décodage) viennent du compte, qui fait foi.
 */
export function mergeProgress(local: ProgressData, remote: ProgressData | null): ProgressData {
  if (!remote) return local
  const union = (a: string[], b: string[]) => [...new Set([...b, ...a])]
  const hints: Record<string, number> = { ...local.hints }
  for (const [k, v] of Object.entries(remote.hints)) hints[k] = Math.max(hints[k] ?? 0, v)
  const labs: Record<string, string[]> = { ...local.labs }
  for (const [k, v] of Object.entries(remote.labs)) if (v.length >= (labs[k]?.length ?? 0)) labs[k] = v
  return {
    version: 1,
    charterAccepted: local.charterAccepted || remote.charterAccepted,
    theme: remote.theme,
    decode: remote.decode,
    learned: union(local.learned, remote.learned),
    completed: union(local.completed, remote.completed),
    hints,
    labs,
  }
}

export function pickProgress(s: ProgressData): ProgressData {
  const { version, charterAccepted, theme, decode, learned, completed, hints, labs } = s
  return { version, charterAccepted, theme, decode, learned, completed, hints, labs }
}
