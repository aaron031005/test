import type { ScenarioObjective } from '../../content/types'
import { useProgress } from '../../store/progress'
import { Icon } from '../../ui/Icon'
import { Md } from '../../ui/Md'

const LEVELS = ['L\'idée', 'L\'outil', 'La forme (avec des trous)']

interface Props {
  scenarioId: string
  objectives: ScenarioObjective[]
  done: boolean[]
  current: number
}

export function ObjectivesPanel({ scenarioId, objectives, done, current }: Props) {
  const count = done.filter(Boolean).length
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={objectives.length} aria-valuenow={count} aria-label="Objectifs réussis">
          <div className="h-full rounded-full bg-phos transition-[width] duration-500" style={{ width: `${(count / objectives.length) * 100}%` }} />
        </div>
        <span className="font-mono text-xs text-muted">
          {count}/{objectives.length}
        </span>
      </div>
      <ol className="space-y-2">
        {objectives.map((o, i) => (
          <ObjectiveItem key={o.id} scenarioId={scenarioId} o={o} index={i} done={done[i] ?? false} active={i === current} />
        ))}
      </ol>
    </div>
  )
}

function ObjectiveItem({ scenarioId, o, index, done, active }: { scenarioId: string; o: ScenarioObjective; index: number; done: boolean; active: boolean }) {
  const key = `${scenarioId}:${o.id}`
  const seen = useProgress((s) => s.hints[key] ?? 0)
  const seeHint = useProgress((s) => s.seeHint)
  return (
    <li className={`rounded-xl border p-3 transition-colors ${done ? 'border-phos/30 bg-phos/5' : active ? 'border-phos/60 bg-surface-2' : 'border-line'}`} aria-current={active ? 'step' : undefined}>
      <div className="flex gap-2.5">
        <span className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs ${done ? 'border-phos bg-phos text-on-phos' : 'border-line text-muted'}`}>
          {done ? <Icon name="check" size={14} /> : index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className={`leading-snug ${done ? 'text-muted' : 'text-ink'}`}>
            <span className="sr-only">{done ? 'Réussi : ' : active ? 'En cours : ' : 'À faire : '}</span>
            {o.goal}
          </p>
          {done && <p className="mt-1.5 text-[14px] leading-snug text-muted"><span className="text-cyan">Ce que tu viens d'apprendre :</span> {o.why}</p>}
        </div>
      </div>
      {active && !done && (
        <div className="mt-3 space-y-2 pl-8">
          {o.hints.slice(0, seen).map((h, lvl) => (
            <p key={lvl} className="line-in rounded-lg border border-amber/40 bg-amber/5 px-3 py-2 text-[14.5px] leading-snug">
              <span className="block font-mono text-[11px] tracking-wider text-amber uppercase">
                Indice {lvl + 1} · {LEVELS[lvl]}
              </span>
              <Md text={h} />
            </p>
          ))}
          {seen < 3 && (
            <button type="button" onClick={() => seeHint(key, seen + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-amber/50 px-3 text-[14px] text-amber hover:bg-amber/10">
              <Icon name="bulb" size={16} />
              {seen === 0 ? 'Un indice ?' : `Indice suivant (${seen + 1}/3)`}
            </button>
          )}
          {seen === 3 && <p className="text-[13px] text-muted">C'est le dernier indice : complète les trous ( ___ ) toi-même. Tu peux le faire.</p>}
        </div>
      )}
    </li>
  )
}
