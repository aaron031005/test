import { memo } from 'react'
import type { Tone } from '../../engine'
import type { Entry } from './useSession'
import { Md } from '../../ui/Md'
import { Icon } from '../../ui/Icon'

const TONE: Record<Tone, string> = {
  dir: 'text-cyan',
  file: 'text-ink',
  hidden: 'text-amber',
  exec: 'text-phos',
  muted: 'text-muted',
  ok: 'text-phos',
  warn: 'text-amber',
  danger: 'text-danger',
  accent: 'text-phos glow-text',
}

interface Props {
  entry: Entry
  decode: boolean
  onUseSuggestion(s: string): void
  promptLabel(cwd: string, user: string): string
}

export const OutputEntry = memo(function OutputEntry({ entry, decode, onUseSuggestion, promptLabel }: Props) {
  const r = entry.result
  return (
    <article className="line-in border-b border-line/50 pb-3 last:border-0" aria-label={`Commande ${entry.masked ? 'masquée' : entry.input}`}>
      <div className="font-mono text-[13px] text-muted">
        {promptLabel(entry.cwd, entry.user)}
        <span className="text-ink"> {entry.masked ? <span aria-label="mot de passe masqué">••••••</span> : entry.input}</span>
      </div>

      {r.output.length > 0 && (
        <div className="mt-1 font-mono text-[13.5px] leading-relaxed">
          {r.output.map((l, i) => (
            <pre key={i} className={`line-in whitespace-pre-wrap break-words ${l.tone ? TONE[l.tone] : ''}`} style={{ animationDelay: `${Math.min(i, 14) * 16}ms` }}>
              {l.text || ' '}
            </pre>
          ))}
        </div>
      )}

      {r.error && (
        <p className="mt-1 font-mono text-[13.5px] text-danger">
          <span aria-hidden>✕ </span>
          <span className="sr-only">Erreur : </span>
          {r.error}
        </p>
      )}

      {r.tip && (
        <div className="mt-2 rounded-xl border border-amber/40 bg-amber/5 p-3 text-[15px] leading-normal">
          <p className="flex gap-2 font-semibold text-amber">
            <Icon name="bulb" className="mt-0.5 shrink-0" />
            <span>
              <span className="sr-only">Explication : </span>
              <Md text={r.tip.cause} />
            </span>
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-6 text-ink marker:text-amber">
            {r.tip.next.map((n) => (
              <li key={n}>
                <Md text={n} />
              </li>
            ))}
          </ol>
          {r.suggestion && (
            <button
              type="button"
              onClick={() => onUseSuggestion(r.suggestion!)}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-amber/50 px-3 font-mono text-sm text-amber hover:bg-amber/10"
            >
              Mettre « {r.suggestion} » dans la ligne
            </button>
          )}
        </div>
      )}

      {decode && r.decode.length > 0 && (
        <details className="mt-2 rounded-xl border border-line bg-surface-2/60 text-[14px]" open>
          <summary className="cursor-pointer px-3 py-2 font-mono text-xs tracking-wider text-cyan uppercase">Décodage</summary>
          <dl className="space-y-2 px-3 pb-3 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-3 sm:gap-y-1.5 sm:space-y-0">
            {r.decode.map((d, i) => {
              const repeat = r.decode.findIndex((x) => x.token === d.token && x.explain === d.explain) < i
              return (
                <div key={i} className="sm:contents">
                  <dt>
                    <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[13px] break-all text-cyan">{d.token}</code>
                  </dt>
                  <dd className="mt-0.5 break-words text-ink/90 sm:mt-0">{repeat ? <span className="text-muted">idem (voir plus haut)</span> : d.explain}</dd>
                </div>
              )
            })}
          </dl>
        </details>
      )}
    </article>
  )
})
