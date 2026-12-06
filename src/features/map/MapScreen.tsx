import { Link } from 'wouter'
import { WORLDS } from '../../content/worlds'
import { useProgress } from '../../store/progress'
import { TopBar } from '../../app/TopBar'
import { Icon } from '../../ui/Icon'
import { useSync, type SyncStatus } from '../../store/cloudSync'

const SYNC_TEXT: Record<SyncStatus, string> = {
  local: 'Progression gardée sur cet appareil.',
  connecting: 'Connexion à ton compte…',
  synced: 'Progression sauvegardée dans ton compte Claude : tu la retrouves sur tous tes appareils.',
  saving: 'Sauvegarde…',
  error: "Sauvegarde dans ton compte impossible pour l'instant : on garde tout ici et on réessaie.",
}

/** Nombre de labos du Monde 1 (gardé ici pour ne pas charger le contenu sur la carte). */
const WORLD1_LABS = 7

export function MapScreen() {
  const completed = useProgress((s) => s.completed)
  const sync = useSync((s) => s.status)
  return (
    <div className="min-h-full">
      <TopBar title="Carte des mondes" back={{ href: '/', label: 'Accueil' }} />
      <main id="contenu" className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="mt-4 mb-1 font-mono text-2xl font-bold">Ta quête</h2>
        <p className="mb-6 max-w-prose text-muted">8 mondes, du terminal jusqu'au terrain. Chaque monde se débloque quand le précédent est terminé.</p>
        <p className={`-mt-4 mb-6 flex items-center gap-2 text-[14px] ${sync === 'error' ? 'text-amber' : 'text-muted'}`} role="status">
          <Icon name="cloud" size={16} className={sync === 'synced' ? 'text-phos' : ''} /> {SYNC_TEXT[sync]}
        </p>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORLDS.map((w, i) => {
            const done = w.id === 1 ? completed.length : 0
            const pct = w.id === 1 ? Math.round((done / WORLD1_LABS) * 100) : 0
            const body = (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-[0.2em] text-muted">MONDE {String(w.id).padStart(2, '0')}</span>
                  {w.available ? (
                    <span className="rounded-full border border-phos/50 px-2 font-mono text-[11px] text-phos">ouvert</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 font-mono text-[11px] text-muted">
                      <Icon name="lock" size={12} /> verrouillé
                    </span>
                  )}
                </div>
                <h3 className={`mt-3 font-mono text-xl font-bold ${w.available ? 'text-ink' : 'text-ink/75'}`}>{w.title}</h3>
                <p className="mt-1 text-[15px] leading-snug text-muted">{w.tagline}</p>
                <p className="mt-3 font-mono text-[11px] tracking-wider text-muted uppercase">Programme</p>
                <ul className="mt-1 space-y-0.5 text-[14px] leading-snug">
                  {w.program.map((p) => (
                    <li key={p} className="flex gap-2">
                      <span className="text-phos" aria-hidden>
                        ›
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
                {w.available && (
                  <div className="mt-4">
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={`Progression du monde ${w.id}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="h-full bg-phos" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-muted">{pct} %</p>
                  </div>
                )}
              </>
            )
            return (
              <li key={w.id} className="line-in" style={{ animationDelay: `${i * 50}ms` }}>
                {w.available ? (
                  <Link href={`/monde/${w.id}`} className="block h-full rounded-2xl border border-phos/40 bg-surface p-4 transition hover:-translate-y-0.5 hover:border-phos hover:shadow-[0_20px_50px_-30px_var(--c-glow)]">
                    {body}
                  </Link>
                ) : (
                  <div className="h-full rounded-2xl border border-dashed border-line bg-surface/60 p-4" aria-label={`Monde ${w.id}, ${w.title}, verrouillé`}>
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </main>
    </div>
  )
}
