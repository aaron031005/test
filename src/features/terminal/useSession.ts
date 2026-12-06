import { useCallback, useMemo, useRef, useState } from 'react'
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

/** Session de terminal liée à un scénario : monde, historique, objectifs atteints. */
export function useSession(scenario: Scenario, onComplete?: (o: ScenarioObjective) => void) {
  const [world, setWorld] = useState<World>(() => scenario.world())
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [typed, setTyped] = useState<string[]>([])
  const nextId = useRef(1)
  const learn = useProgress((s) => s.learn)

  const done = useMemo(() => scenario.objectives.map((o) => firstIndex(o.check, history) !== -1), [scenario, history])
  /** Premier objectif non atteint (les objectifs se font dans l'ordre proposé, mais rien n'est bloqué) */
  const current = done.indexOf(false)

  const submit = useCallback(
    (line: string) => {
      const wasPrompt = Boolean(world.pending)
      const out = run(world, line, { allowed: scenario.allowed })
      const entry = toHistoryEntry(line, out, wasPrompt)
      const nextHistory = [...history, entry]
      // objectifs nouvellement atteints
      scenario.objectives.forEach((o, i) => {
        if (!done[i] && firstIndex(o.check, nextHistory) !== -1) onComplete?.(o)
      })
      setHistory(nextHistory)
      setWorld(out.world)
      if (!wasPrompt && line.trim()) setTyped((t) => [...t, line])
      if (!wasPrompt && !out.result.error) learn(parse(line).segments.map((s) => s.name).filter(Boolean))
      setEntries((e) =>
        out.result.clear
          ? []
          : [...e, { id: nextId.current++, input: wasPrompt ? '' : line, masked: wasPrompt, cwd: world.cwd, user: world.user, result: out.result }],
      )
      return out.result
    },
    [world, history, scenario, done, onComplete, learn],
  )

  const cancel = useCallback(() => {
    setWorld((w) => cancelPending(w))
    setEntries((e) => [...e, { id: nextId.current++, input: '^C', masked: false, cwd: world.cwd, user: world.user, result: { output: [{ text: 'Saisie annulée.', tone: 'muted' }], decode: [], events: [] } }])
  }, [world])

  const reset = useCallback(() => {
    setWorld(scenario.world())
    setHistory([])
    setEntries([])
  }, [scenario])

  return { world, history, entries, typed, done, current, submit, cancel, reset }
}

export type Session = ReturnType<typeof useSession>
