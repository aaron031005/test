import { DEFAULT_PROGRESS, type ProgressData, type ProgressRepo } from './repo'

const KEY = 'cyber-quete:v1'

function migrate(raw: unknown): ProgressData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PROGRESS }
  // Une seule version pour l'instant : on complète les champs manquants.
  return { ...DEFAULT_PROGRESS, ...(raw as Partial<ProgressData>), version: 1 }
}

/** Certains cadres sécurisés (artefact, navigation privée) refusent même l'ACCÈS à localStorage. */
function safeStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function createLocalRepo(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined = safeStorage()): ProgressRepo {
  return {
    load() {
      try {
        const txt = storage?.getItem(KEY)
        return migrate(txt ? JSON.parse(txt) : null)
      } catch {
        return { ...DEFAULT_PROGRESS }
      }
    },
    save(data) {
      try {
        storage?.setItem(KEY, JSON.stringify(data))
      } catch {
        /* stockage plein ou navigation privée : on continue sans sauvegarde */
      }
    },
    reset() {
      try {
        storage?.removeItem(KEY)
      } catch {
        /* rien à effacer */
      }
    },
  }
}
