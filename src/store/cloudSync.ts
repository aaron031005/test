import { create } from 'zustand'
import { getCapability, type DocRef } from '../platform/claude'
import { migrate, mergeProgress, pickProgress, type ProgressData } from './repo'
import { replaceProgress, useProgress } from './progress'

/**
 * Sauvegarde durable : la progression est copiée dans l'espace PRIVÉ de l'élève
 * (data/users/<son id>/progress), lisible par lui seul — pas même par le propriétaire de l'artefact.
 * Au démarrage : on lit le compte, on fusionne avec cet appareil, puis chaque changement
 * est réécrit (regroupé, une écriture à la fois).
 */
export type SyncStatus = 'local' | 'connecting' | 'synced' | 'saving' | 'error'

export const useSync = create<{ status: SyncStatus }>()(() => ({ status: 'local' }))

const DEBOUNCE_MS = 1200
const TIMEOUT_MS = 10_000

let started = false

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms)
    p.then(
      (v) => {
        clearTimeout(t)
        resolve(v)
      },
      (e: unknown) => {
        clearTimeout(t)
        reject(e instanceof Error ? e : new Error(String(e)))
      },
    )
  })
}

export async function startCloudSync(): Promise<void> {
  if (started) return
  started = true
  const [db, user] = await Promise.all([getCapability('db'), getCapability('user')])
  if (!db || !user) return // hors artefact ou non connecté : mode local
  const id = await user.id().catch(() => null)
  if (!id) return
  useSync.setState({ status: 'connecting' })
  let ref: DocRef
  try {
    ref = db.doc(`data/users/${id}/progress`)
  } catch {
    useSync.setState({ status: 'error' })
    return
  }

  let remote: ProgressData | null
  try {
    const snap = await withTimeout(ref.get(), TIMEOUT_MS)
    remote = snap.exists ? migrate(snap.data()) : null
  } catch {
    useSync.setState({ status: 'error' })
    return
  }

  const merged = mergeProgress(pickProgress(useProgress.getState()), remote)
  replaceProgress(merged)
  let lastSaved = JSON.stringify(remote ? merged : null)

  let timer: ReturnType<typeof setTimeout> | undefined
  let writing = false
  let again = false

  const flush = async () => {
    if (writing) {
      again = true
      return
    }
    const data = pickProgress(useProgress.getState())
    const json = JSON.stringify(data)
    if (json === lastSaved) {
      useSync.setState({ status: 'synced' })
      return
    }
    writing = true
    useSync.setState({ status: 'saving' })
    try {
      await ref.set({ ...data, updatedAt: new Date().toISOString() })
      lastSaved = json
      useSync.setState({ status: 'synced' })
    } catch {
      useSync.setState({ status: 'error' })
    } finally {
      writing = false
      if (again) {
        again = false
        void flush()
      }
    }
  }

  useProgress.subscribe(() => {
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), DEBOUNCE_MS)
  })
  // L'élève ferme l'onglet ou change d'appli : on écrit tout de suite.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      clearTimeout(timer)
      void flush()
    }
  })
  // Première écriture si cet appareil avait des choses que le compte n'avait pas.
  await flush()
}
