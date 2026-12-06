import { useCallback, useMemo, useState } from 'react'
import { cancelPending, firstIndex, parse, run, toHistoryEntry, type CmdResult, type HistoryEntry, type World } from '../../engine'
import type { Scenario, ScenarioObjective } from '../../content/types'
import { useProgress } from '../../store/progress'

export interface Entry {
  id: number
  input: string
  masked: boolean
  cwd: string
  user: string
  result: CmdResult
}

interface State {
  world: World
  history: HistoryEntry[]
  entries: Entry[]
  typed: string[]
  /** Compteur pour les identifiants d'affichage */
  seq: number
  /** Toutes les lignes envoyées (réponses aux invites comprises) : rejouées pour reprendre le labo */
  lines: string[]
}

/** Applique une ligne : fonction pure, utilisée en direct ET pour rejouer une sauvegarde. */
function step(s: State, line: string, scenario: Scenario): { state: State; result: CmdResult; wasPrompt: boolean } {
  const wasPrompt = Boolean(s.world.pending)
  const out = run(s.world, line, { allowed: scenario.allowed })
  const entry: Entry = { id: s.seq, input: wasPrompt ? '' : line, masked: wasPrompt, cwd: s.world.cwd, user: s.world.user, result: out.result }
  return {
    wasPrompt,
    result: out.result,
    state: {
      world: out.world,
      history: [...s.history, toHistoryEntry(line, out, wasPrompt)],
      entries: out.result.clear ? [] : [...s.entries, entry],
      typed: !wasPrompt && line.trim() ? [...s.typed, line] : s.typed,
      lines: [...s.lines, line],
      seq: s.seq + 1,
    },
  }
}

/** Marqueur « Ctrl+C » dans la sauvegarde : annule une invite de mot de passe lors de la reprise. */
export const CANCEL = '\u0003'

function cancelState(s: State): State {
  return {
    ...s,
    world: cancelPending(s.world),
    lines: [...s.lines, CANCEL],
    seq: s.seq + 1,
    entries: [...s.entries, { id: s.seq, input: '^C', masked: false, cwd: s.world.cwd, user: s.world.user, result: { output: [{ text: 'Saisie annulée.', tone: 'muted' }], decode: [], events: [] } }],
  }
}

function fresh(scenario: Scenario): State {
  return { world: scenario.world(), history: [], entries: [], typed: [], lines: [], seq: 1 }
}

/** Reconstruit l'état d'un labo à partir des lignes sauvegardées (pur, testé). */
export function replay(scenario: Scenario, saved: readonly string[]): State {
  let s = fresh(scenario)
  for (const line of saved) s = line === CANCEL ? cancelState(s) : step(s, line, scenario).state
  return s
}

/** Session de terminal liée à un scénario : monde, historique, objectifs atteints. Reprend la sauvegarde. */
export function useSession(scenario: Scenario, onComplete?: (o: ScenarioObjective) => void) {
  const [state, setState] = useState<State>(() => replay(scenario, useProgress.getState().labs[scenario.id] ?? []))
  const [resumed, setResumed] = useState(() => state.lines.length > 0)
  const learn = useProgress((s) => s.learn)
  const saveLab = useProgress((s) => s.saveLab)
  const { world, history, entries, typed } = state

  const done = useMemo(() => scenario.objectives.map((o) => firstIndex(o.check, history) !== -1), [scenario, history])
  /** Premier objectif non atteint (les objectifs se font dans l'ordre proposé, mais rien n'est bloqué) */
  const current = done.indexOf(false)

  const submit = useCallback(
    (line: string) => {
      const { state: next, result, wasPrompt } = step(state, line, scenario)
      scenario.objectives.forEach((o, i) => {
        if (!done[i] && firstIndex(o.check, next.history) !== -1) onComplete?.(o)
      })
      setState(next)
      saveLab(scenario.id, next.lines)
      if (!wasPrompt && !result.error) learn(parse(line).segments.map((s) => s.name).filter(Boolean))
      return result
    },
    [state, scenario, done, onComplete, learn, saveLab],
  )

  const cancel = useCallback(() => {
    const next = cancelState(state)
    setState(next)
    if (state.world.pending) saveLab(scenario.id, next.lines)
  }, [state, scenario, saveLab])

  const reset = useCallback(() => {
    setState(fresh(scenario))
    saveLab(scenario.id, [])
    setResumed(false)
  }, [scenario, saveLab])

  return { world, history, entries, typed, done, current, submit, cancel, reset, resumed }
}

export type Session = ReturnType<typeof useSession>
