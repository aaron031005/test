import type { ReactNode } from 'react'
import type { CalloutKind } from '../content/types'

const STYLE: Record<CalloutKind | 'info', { label: string; icon: string; cls: string }> = {
  retenir: { label: 'À retenir', icon: '★', cls: 'border-phos/50 text-phos' },
  piege: { label: 'Piège', icon: '⚠', cls: 'border-amber/60 text-amber' },
  attaquant: { label: 'Côté attaquant', icon: '🗡', cls: 'border-danger/60 text-danger' },
  defenseur: { label: 'Côté défenseur', icon: '🛡', cls: 'border-cyan/60 text-cyan' },
  simplifie: { label: 'Simplifié', icon: '≈', cls: 'border-line text-muted' },
  info: { label: 'Info', icon: 'i', cls: 'border-line text-muted' },
}

/** Encadré pédagogique : icône + libellé (jamais la couleur seule). */
export function Callout({ kind, children }: { kind: CalloutKind | 'info'; children: ReactNode }) {
  const s = STYLE[kind]
  return (
    <aside className={`rounded-xl border-l-4 bg-surface-2 px-4 py-3 ${s.cls}`}>
      <div className="mb-1 font-mono text-xs tracking-wider uppercase">
        <span aria-hidden>{s.icon}</span> {s.label}
      </div>
      <div className="text-ink">{children}</div>
    </aside>
  )
}
