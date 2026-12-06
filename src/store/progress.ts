import { create } from 'zustand'
import { DEFAULT_PROGRESS, MAX_LAB_LINES, pickProgress, type ProgressData, type ProgressRepo } from './repo'
import { createLocalRepo } from './localRepo'

let repo: ProgressRepo = createLocalRepo()

/** Permet de brancher une autre source (tests, autre stockage). */
export function setProgressRepo(r: ProgressRepo) {
  repo = r
  useProgress.setState(r.load())
}

/** Remplace toute la progression (ex. après fusion avec le compte) et la garde aussi en local. */
export function replaceProgress(data: ProgressData) {
  useProgress.setState(data)
  repo.save(data)
}

interface Actions {
  acceptCharter(): void
  toggleTheme(): void
  setDecode(on: boolean): void
  learn(cmds: string[]): void
  complete(id: string): void
  seeHint(key: string, level: number): void
  /** Mémorise les lignes tapées dans un labo (vide = labo recommencé) */
  saveLab(id: string, lines: string[]): void
  resetAll(): void
}

export const useProgress = create<ProgressData & Actions>()((set, get) => {
  const persist = (patch: Partial<ProgressData>) => {
    set(patch)
    repo.save(pickProgress(get()))
  }
  return {
    ...repo.load(),
    acceptCharter: () => persist({ charterAccepted: true }),
    toggleTheme: () => persist({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
    setDecode: (on) => persist({ decode: on }),
    learn: (cmds) => {
      const cur = get().learned
      const added = cmds.filter((c) => !cur.includes(c))
      if (added.length) persist({ learned: [...cur, ...added] })
    },
    complete: (id) => {
      if (!get().completed.includes(id)) persist({ completed: [...get().completed, id] })
    },
    seeHint: (key, level) => {
      if ((get().hints[key] ?? 0) < level) persist({ hints: { ...get().hints, [key]: level } })
    },
    saveLab: (id, lines) => {
      const labs = { ...get().labs }
      if (lines.length) labs[id] = lines.slice(-MAX_LAB_LINES)
      else delete labs[id]
      persist({ labs })
    },
    resetAll: () => {
      repo.reset()
      persist({ ...DEFAULT_PROGRESS, hints: {}, labs: {}, charterAccepted: true })
    },
  }
})
