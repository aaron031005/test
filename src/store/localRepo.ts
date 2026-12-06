import { DEFAULT_PROGRESS, migrate, type ProgressRepo } from './repo'

const KEY = 'cyber-quete:v1'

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
        return migrate(null)
      }
    },
    save(data) {
      try {
        storage?.setItem(KEY, JSON.stringify(data))
      } catch {
        /* stockage plein ou navigation privée : on continue sans sauvegarde locale */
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

export { DEFAULT_PROGRESS }
