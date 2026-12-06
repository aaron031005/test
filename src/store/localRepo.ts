import { DEFAULT_PROGRESS, type ProgressData, type ProgressRepo } from './repo'

const KEY = 'cyber-quete:v1'

function migrate(raw: unknown): ProgressData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PROGRESS }
  // Une seule version pour l'instant : on complète les champs manquants.
  return { ...DEFAULT_PROGRESS, ...(raw as Partial<ProgressData>), version: 1 }
}

export function createLocalRepo(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined = globalThis.localStorage): ProgressRepo {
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
      storage?.removeItem(KEY)
    },
  }
}
