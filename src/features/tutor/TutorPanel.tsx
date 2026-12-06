import { useEffect, useRef, useState } from 'react'
import type { Scenario } from '../../content/types'
import type { Session } from '../terminal/useSession'
import { useProgress } from '../../store/progress'
import { isSampleError, type SampleFn } from '../../platform/claude'
import { Md } from '../../ui/Md'
import { Icon } from '../../ui/Icon'
import { buildContext, buildInput, TUTOR_RULES, type ChatTurn } from './prompt'

const STARTERS = ["Je ne comprends pas ce qu'on me demande", "Explique-moi ma dernière erreur", 'Je ne sais même pas par où commencer']

function errorCopy(code: string): string {
  switch (code) {
    case 'not_granted':
    case 'sampling_disabled':
    case 'not_declared':
    case 'capability_disabled':
    case 'capability_removed':
      return "Claude n'est pas autorisé ici. Tu peux quand même utiliser les indices et « Je suis perdu »."
    case 'rate_limited':
      return 'Trop de questions d\'un coup : attends un peu et réessaie.'
    case 'session_expired':
      return 'Ta session Claude a expiré : reconnecte-toi puis réessaie.'
    case 'refused':
      return 'Claude ne peut pas répondre à ce message. Reformule ta question autour du labo.'
    default:
      return 'La réponse a été coupée (souci de connexion). Réessaie.'
  }
}

const FATAL = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'])

interface Props {
  sample: SampleFn
  scenario: Scenario
  session: Session
  onUnavailable(): void
}

export function TutorPanel({ sample, scenario, session, onUnavailable }: Props) {
  const hints = useProgress((s) => s.hints)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [text, setText] = useState('')
  const ctl = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => ctl.current?.abort(), [])
  useEffect(() => endRef.current?.scrollIntoView({ block: 'end' }), [turns, pending])

  const busy = pending !== null

  async function ask(message: string) {
    const q = message.trim()
    if (!q || busy) return
    const next: ChatTurn[] = [...turns, { role: 'user', content: q }]
    setTurns(next)
    setText('')
    setNote(null)
    setPending('')
    const context = buildContext({
      scenario,
      current: session.current === -1 ? scenario.objectives.length : session.current,
      done: session.done,
      hintsSeen: scenario.objectives.map((o) => hints[`${scenario.id}:${o.id}`] ?? 0),
      cwd: session.world.cwd,
      user: session.world.user,
      entries: session.entries,
    })
    const c = new AbortController()
    ctl.current = c
    try {
      const { text: answer, truncated } = await sample(buildInput(TUTOR_RULES, context, next), {
        signal: c.signal,
        cache: false,
        onText: ({ text: t }) => setPending(t),
      })
      setTurns([...next, { role: 'assistant', content: answer }])
      if (truncated) setNote('Réponse coupée : pose une question plus précise.')
    } catch (e) {
      const code = isSampleError(e) ? e.code : 'upstream_error'
      const partial = isSampleError(e) && code !== 'refused' ? e.text : undefined
      if (partial) setTurns([...next, { role: 'assistant', content: `${partial} …` }])
      if (code !== 'cancelled') setNote(errorCopy(code))
      if (FATAL.has(code)) onUnavailable()
    } finally {
      setPending(null)
      ctl.current = null
    }
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <p className="rounded-xl border border-cyan/30 bg-cyan/5 px-3 py-2 text-[14px] leading-snug text-muted">
        Pose tes questions comme à un prof. Claude voit ton objectif, tes dernières commandes et tes erreurs. Il t'aide à <strong className="text-ink">comprendre</strong>, mais il ne te donnera pas la réponse : c'est toi qui trouves.
      </p>

      <div className="flex-1 space-y-3" aria-live="polite">
        {turns.length === 0 && !busy && (
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => void ask(s)} className="min-h-11 rounded-xl border border-line px-3 text-left text-[14px] hover:border-cyan hover:text-cyan">
                {s}
              </button>
            ))}
          </div>
        )}
        {turns.map((t, i) => (
          <Bubble key={i} turn={t} />
        ))}
        {busy && (pending ? <Bubble turn={{ role: 'assistant', content: pending }} /> : <p className="font-mono text-sm text-muted" role="status"><span className="caret mr-1 text-cyan">▌</span>Claude réfléchit…</p>)}
        {note && <p className="text-[14px] text-amber">{note}</p>}
        <div ref={endRef} />
      </div>

      <form
        className="sticky bottom-0 flex items-end gap-2 bg-surface pt-1 pb-[env(safe-area-inset-bottom)]"
        onSubmit={(e) => {
          e.preventDefault()
          void ask(text)
        }}
      >
        <label htmlFor="tutor-input" className="sr-only">
          Ta question pour Claude
        </label>
        <textarea
          id="tutor-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void ask(text)
            }
          }}
          rows={2}
          maxLength={800}
          placeholder="Ex. : c'est quoi un chemin relatif ?"
          className="min-h-11 flex-1 resize-none rounded-xl border border-line bg-bg px-3 py-2 text-[16px] focus:border-cyan focus:outline-none"
        />
        {busy ? (
          <button type="button" onClick={() => ctl.current?.abort()} className="inline-flex min-h-11 items-center rounded-xl border border-danger/60 px-3 text-[14px] text-danger">
            Stop
          </button>
        ) : (
          <button type="submit" disabled={!text.trim()} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-cyan px-3 font-semibold text-bg disabled:opacity-40">
            <Icon name="up" size={18} /> Envoyer
          </button>
        )}
      </form>
    </div>
  )
}

function Bubble({ turn }: { turn: ChatTurn }) {
  const me = turn.role === 'user'
  return (
    <div className={`max-w-[92%] rounded-2xl px-3 py-2 text-[15px] leading-relaxed whitespace-pre-wrap ${me ? 'ml-auto border border-line bg-surface-2' : 'border border-cyan/40 bg-cyan/5'}`}>
      <span className="sr-only">{me ? 'Toi : ' : 'Claude : '}</span>
      <Md text={turn.content.replace(/\*\*(.+?)\*\*/g, '$1')} />
    </div>
  )
}
