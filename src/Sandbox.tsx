/**
 * Bac à sable du jalon M1 : permet de tester le moteur dans un navigateur.
 * Remplacé par la vraie interface au jalon M2.
 */
import { useMemo, useState } from 'react'
import { complete, isDone, run, toHistoryEntry, type CmdResult, type HistoryEntry, type World } from './engine'
import { SCENARIOS } from './content/world1/scenarios'
import type { ScenarioId } from './content/types'

interface Entry {
  input: string
  result: CmdResult
  prompt: string
}

const TONE: Record<string, string> = {
  dir: 'text-cyan',
  hidden: 'text-amber',
  exec: 'text-phos',
  muted: 'text-muted',
  ok: 'text-phos',
  warn: 'text-amber',
  danger: 'text-danger',
  accent: 'text-phos',
}

export function Sandbox() {
  const [id, setId] = useState<ScenarioId>('arbre')
  const scenario = SCENARIOS[id]
  const [world, setWorld] = useState<World>(() => scenario.world())
  const [entries, setEntries] = useState<Entry[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [line, setLine] = useState('')
  const [options, setOptions] = useState<string[]>([])

  const reset = (next: ScenarioId) => {
    setId(next)
    setWorld(SCENARIOS[next].world())
    setEntries([])
    setHistory([])
  }

  const promptText = world.pending ? world.pending.label : `📍 ${world.cwd} · 👤 ${world.user}`
  const done = useMemo(() => scenario.objectives.map((o) => isDone(o.check, history)), [scenario, history])

  const submit = () => {
    const wasPrompt = Boolean(world.pending)
    const o = run(world, line, { allowed: scenario.allowed })
    setHistory((h) => [...h, toHistoryEntry(line, o, wasPrompt)])
    setEntries((e) => (o.result.clear ? [] : [...e, { input: wasPrompt ? '••••' : line, result: o.result, prompt: promptText }]))
    setWorld(o.world)
    setLine('')
    setOptions([])
  }

  return (
    <main className="mx-auto flex min-h-full max-w-3xl flex-col gap-4 p-4">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-lg text-phos">Cyber Quête · bac à sable du moteur (M1)</h1>
        <label className="ml-auto text-sm text-muted">
          Scénario{' '}
          <select className="min-h-11 rounded-lg border border-line bg-surface px-2 text-ink" value={id} onChange={(e) => reset(e.target.value as ScenarioId)}>
            {Object.values(SCENARIOS).map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
      </header>
      <p className="rounded-xl border border-line bg-surface p-3 text-sm leading-relaxed">{scenario.brief}</p>
      <ol className="space-y-1 text-sm">
        {scenario.objectives.map((o, i) => (
          <li key={o.id}>
            <span aria-hidden>{done[i] ? '✓' : '○'}</span> <span className="sr-only">{done[i] ? 'Réussi : ' : 'À faire : '}</span>
            <span className={done[i] ? 'text-phos' : ''}>{o.goal}</span>
          </li>
        ))}
      </ol>
      <section aria-live="polite" className="flex-1 space-y-3 rounded-xl border border-line bg-surface p-3 font-mono text-sm">
        {entries.map((e, i) => (
          <div key={i}>
            <div className="text-muted">{e.prompt}</div>
            <div>$ {e.input}</div>
            {e.result.output.map((l, j) => (
              <pre key={j} className={`whitespace-pre-wrap ${l.tone ? TONE[l.tone] : ''}`}>
                {l.text}
              </pre>
            ))}
            {e.result.error && <div className="text-danger">✕ {e.result.error}</div>}
            {e.result.tip && (
              <div className="mt-1 rounded-lg border border-amber/40 p-2 font-sans text-amber">
                <div>💡 {e.result.tip.cause}</div>
                <ul className="list-disc pl-5">
                  {e.result.tip.next.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
            {e.result.decode.length > 0 && (
              <details className="mt-1 font-sans text-xs text-muted">
                <summary>Décodage</summary>
                <ul>
                  {e.result.decode.map((d, k) => (
                    <li key={k}>
                      <code className="text-cyan">{d.token}</code> : {d.explain}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        ))}
      </section>
      {options.length > 0 && <div className="font-mono text-xs text-muted">{options.join('   ')}</div>}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="flex flex-col gap-1"
      >
        <label htmlFor="cmd" className="font-mono text-xs text-muted">
          {promptText}
        </label>
        <input
          id="cmd"
          className="min-h-11 rounded-lg border border-line bg-bg px-3 font-mono text-ink"
          value={line}
          type={world.pending ? 'password' : 'text'}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setLine(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab' && !world.pending) {
              e.preventDefault()
              const c = complete(world, line, scenario.allowed)
              setLine(c.line)
              setOptions(c.options)
            }
          }}
        />
      </form>
    </main>
  )
}
