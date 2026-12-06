import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { complete, getCommand } from '../../engine'
import type { Session } from './useSession'
import { OutputEntry } from './OutputEntry'
import { Icon } from '../../ui/Icon'

export interface TerminalHandle {
  /** Ajoute du texte à la ligne de commande (depuis l'arbre, une suggestion…) */
  insert(text: string, replace?: boolean): void
  focus(): void
}

interface Props {
  session: Session
  allowed: readonly string[]
  hostname: string
  decode: boolean
  onToggleDecode(): void
  ref?: Ref<TerminalHandle>
}

function shortPath(cwd: string, home: string | undefined) {
  if (home && (cwd === home || cwd.startsWith(home + '/'))) return '~' + cwd.slice(home.length)
  return cwd
}

export function Terminal({ session, allowed, hostname, decode, onToggleDecode, ref }: Props) {
  const { world, entries, typed } = session
  const [line, setLine] = useState('')
  const [options, setOptions] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pending = world.pending
  const isRoot = world.user === 'root'

  const promptLabel = (cwd: string, user: string) => `${user}@${hostname}:${shortPath(cwd, world.accounts[user]?.home)}${user === 'root' ? '#' : '$'}`

  useImperativeHandle(ref, () => ({
    insert(text, replace) {
      setLine((cur) => (replace || cur.trim() === '' ? text : cur.endsWith(' ') ? cur + text : `${cur} ${text}`))
      inputRef.current?.focus()
    },
    focus: () => inputRef.current?.focus(),
  }))

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [entries.length])

  const doComplete = () => {
    if (pending) return
    const c = complete(world, line, allowed)
    setLine(c.line)
    setOptions(c.options)
    inputRef.current?.focus()
  }
  const recall = (dir: -1 | 1) => {
    if (pending || typed.length === 0) return
    const base = histIdx ?? typed.length
    const next = Math.max(0, Math.min(typed.length, base + dir))
    setHistIdx(next === typed.length ? null : next)
    setLine(next === typed.length ? '' : (typed[next] ?? ''))
    inputRef.current?.focus()
  }
  const submit = () => {
    session.submit(line)
    setLine('')
    setOptions([])
    setHistIdx(null)
  }
  const chip = (token: string) => {
    const text = token === '|' ? '| ' : `${token} `
    setLine((cur) => (cur.trim() === '' ? text : cur.endsWith(' ') ? cur + text : `${cur} ${text}`))
    inputRef.current?.focus()
  }

  const last = entries[entries.length - 1]
  const announce = last
    ? last.result.error
      ? `Erreur : ${last.result.error}. ${last.result.tip?.cause ?? ''}`
      : last.result.output
          .slice(0, 4)
          .map((l) => l.text)
          .join('. ') || 'Commande exécutée.'
    : ''
  const chips = allowed.filter((c) => c !== 'clear' && c !== 'help')

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface/90 shadow-[0_0_0_1px_rgb(0_0_0/0.2),0_20px_60px_-30px_var(--c-glow)]" aria-label="Terminal simulé">
      {/* HUD : où suis-je, qui suis-je — toujours visible */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-surface-2/80 px-3 py-2 font-mono text-[12.5px]">
        <span className="flex items-center gap-1.5" title="Dossier où tu te trouves">
          <span aria-hidden>📍</span>
          <span className="sr-only">Dossier actuel :</span>
          <span className="text-phos">{world.cwd}</span>
        </span>
        <span className={`flex items-center gap-1.5 ${isRoot ? 'text-danger' : 'text-ink'}`} title="Identité utilisée">
          <span aria-hidden>👤</span>
          <span className="sr-only">Identité :</span>
          {world.user}
          {isRoot && <span className="rounded border border-danger/50 px-1 text-[10px] tracking-wider uppercase">admin</span>}
        </span>
        <button
          type="button"
          onClick={onToggleDecode}
          aria-pressed={decode}
          className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-[12px] tracking-wider text-muted uppercase hover:text-cyan"
        >
          <Icon name="eye" size={16} />
          Décodage <span className={decode ? 'text-cyan' : ''}>{decode ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      <div ref={scrollRef} className="scanlines min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3">
        {entries.length === 0 && (
          <div className="font-mono text-[13.5px] text-muted">
            <p className="boot">Terminal simulé prêt. Rien de ce que tu tapes ne touche un vrai système.</p>
            <p className="boot" style={{ animationDelay: '250ms' }}>
              Tape <span className="text-cyan">help</span> pour la liste des commandes, ou touche une commande en bas.
            </p>
          </div>
        )}
        {entries.map((e) => (
          <OutputEntry key={e.id} entry={e} decode={decode} promptLabel={promptLabel} onUseSuggestion={(s) => { setLine(s); inputRef.current?.focus() }} />
        ))}
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </div>

      {/* Zone de saisie */}
      <div className="border-t border-line bg-bg/70 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {options.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5 px-1 font-mono text-[12.5px] text-muted" aria-label="Choix possibles">
            {options.map((o) => (
              <button key={o} type="button" className="min-h-9 rounded-md border border-line px-2 hover:text-phos" onClick={() => {
                const base = line.slice(0, line.lastIndexOf(' ') + 1)
                const dir = line.slice(base.length)
                const prefix = dir.includes('/') ? dir.slice(0, dir.lastIndexOf('/') + 1) : ''
                setLine(base + prefix + o + (o.endsWith('/') ? '' : ' '))
                setOptions([])
                inputRef.current?.focus()
              }}>
                {o}
              </button>
            ))}
          </div>
        )}

        <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="toolbar" aria-label="Commandes tactiles">
          {pending ? (
            <button type="button" onClick={() => { session.cancel(); inputRef.current?.focus() }} className="min-h-11 shrink-0 rounded-lg border border-danger/50 px-3 font-mono text-sm text-danger">
              Annuler la saisie
            </button>
          ) : (
            <>
              <button type="button" onClick={doComplete} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg border border-phos/40 px-3 font-mono text-sm text-phos" aria-label="Compléter (touche Tab)">
                <Icon name="tab" size={16} /> Tab
              </button>
              <button type="button" onClick={() => recall(-1)} disabled={typed.length === 0} className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-line px-3 text-sm text-muted disabled:opacity-40" aria-label="Commande précédente (flèche haut)">
                <Icon name="up" size={16} />
              </button>
              {chips.map((c) => (
                <button key={c} type="button" onClick={() => chip(c)} title={getCommand(c)?.summary} className="min-h-11 shrink-0 rounded-lg border border-line bg-surface px-3 font-mono text-sm hover:border-phos hover:text-phos">
                  {c}
                </button>
              ))}
              <button type="button" onClick={() => chip('|')} className="min-h-11 shrink-0 rounded-lg border border-line bg-surface px-3 font-mono text-sm" aria-label="Tube : barre verticale">
                |
              </button>
            </>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="flex items-center gap-2"
        >
          {/* Sur mobile : le HUD affiche déjà dossier et identité, on garde juste $ / # (le libellé complet reste lu par les lecteurs d'écran) */}
          <label htmlFor="term-input" className={`shrink-0 font-mono text-[13px] ${pending ? 'max-w-[40%] text-amber' : `${isRoot ? 'text-danger' : 'text-phos'} max-sm:sr-only sm:max-w-[45%] sm:truncate`}`}>
            {pending ? pending.label : promptLabel(world.cwd, world.user)}
          </label>
          {!pending && (
            <span aria-hidden className={`font-mono text-[15px] sm:hidden ${isRoot ? 'text-danger' : 'text-phos'}`}>
              {isRoot ? '#' : '$'}
            </span>
          )}
          <input
            id="term-input"
            ref={inputRef}
            value={line}
            onChange={(e) => {
              setLine(e.target.value)
              setHistIdx(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault()
                doComplete()
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                recall(-1)
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                recall(1)
              } else if (e.key === 'c' && e.ctrlKey && pending) {
                e.preventDefault()
                session.cancel()
              }
            }}
            type={pending ? 'password' : 'text'}
            enterKeyHint="send"
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            aria-describedby="term-help"
            placeholder={pending ? 'rien ne s\'affiche, c\'est normal' : 'tape une commande…'}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 font-mono text-[16px] text-ink placeholder:text-muted/70 focus:border-phos focus:outline-none"
          />
          <button type="submit" className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-phos text-on-phos" aria-label="Exécuter la commande">
            <Icon name="terminal" />
          </button>
        </form>
        <p id="term-help" className="sr-only">
          Entrée pour exécuter. Tab pour compléter. Flèche haut pour la commande précédente.
        </p>
      </div>
    </section>
  )
}
