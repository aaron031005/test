import { useEffect, useMemo, useRef, useState } from 'react'
import { normalizeAnswer } from '../../engine'
import { LEXICON } from '../../content/lexicon'
import { useUi } from '../../store/ui'
import { Icon } from '../../ui/Icon'

export function Lexicon() {
  const focusTerm = useUi((s) => s.focusTerm)
  const [q, setQ] = useState('')
  const listRef = useRef<HTMLUListElement>(null)
  const results = useMemo(() => {
    const n = normalizeAnswer(q)
    if (!n) return LEXICON
    return LEXICON.filter((t) => normalizeAnswer(`${t.term} ${t.short} ${t.long ?? ''}`).includes(n))
  }, [q])

  useEffect(() => {
    if (focusTerm) listRef.current?.querySelector(`#terme-${focusTerm}`)?.scrollIntoView({ block: 'center' })
  }, [focusTerm])

  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Rechercher un terme</span>
        <Icon name="search" size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Chercher : droits, cron, ip…"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-h-11 w-full rounded-xl border border-line bg-bg pr-3 pl-10 text-[16px] focus:border-phos focus:outline-none"
        />
      </label>
      <p className="mt-2 text-[13px] text-muted" aria-live="polite">
        {results.length} terme{results.length > 1 ? 's' : ''}
      </p>
      <ul ref={listRef} className="mt-3 space-y-2">
        {results.map((t) => (
          <li key={t.id} id={`terme-${t.id}`} className={`rounded-xl border p-3 ${t.id === focusTerm ? 'border-phos' : 'border-line'}`}>
            <h3 className="font-semibold text-phos">{t.term}</h3>
            <p className="mt-0.5 leading-snug">{t.short}</p>
            {t.long && <p className="mt-1.5 text-[15px] leading-snug text-muted">{t.long}</p>}
            {t.example && <p className="mt-1.5 font-mono text-[13px] text-cyan">{t.example}</p>}
            {t.simplified && <p className="mt-1.5 text-[12px] text-muted">≈ Définition simplifiée.</p>}
          </li>
        ))}
      </ul>
      {results.length === 0 && <p className="text-muted">Aucun terme ne correspond. Essaie un mot plus court.</p>}
    </div>
  )
}
