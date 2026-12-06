import { create } from 'zustand'
import { DEFAULT_PROGRESS, type ProgressData, type ProgressRepo } from './repo'
import { createLocalRepo } from './localRepo'

let repo: ProgressRepo = createLocalRepo()

/** Permet de brancher une autre source (tests, Supabase plus tard). */
export function setProgressRepo(r: ProgressRepo) {
  repo = r
  useProgress.setState(r.load())
}

interface Actions {
  acceptCharter(): void
  toggleTheme(): void
  setDecode(on: boolean): void
  learn(cmds: string[]): void
  complete(id: string): void
  seeHint(key: string, level: number): void
  resetAll(): void
}

export const useProgress = create<ProgressData & Actions>()((set, get) => {
  const persist = (patch: Partial<ProgressData>) => {
    set(patch)
    const { version, charterAccepted, theme, decode, learned, completed, hints } = get()
    repo.save({ version, charterAccepted, theme, decode, learned, completed, hints })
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
    resetAll: () => {
      repo.reset()
      set({ ...DEFAULT_PROGRESS, charterAccepted: true })
    },
  }
})
