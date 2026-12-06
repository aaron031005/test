import { Link } from 'wouter'
import { SCENARIOS } from '../../content/world1'
import { WORLDS } from '../../content/worlds'
import { useProgress } from '../../store/progress'
import { TopBar } from '../../app/TopBar'
import { Icon } from '../../ui/Icon'

export default function WorldScreen({ id }: { id: number }) {
  const meta = WORLDS.find((w) => w.id === id)
  const completed = useProgress((s) => s.completed)
  if (!meta?.available)
    return (
      <div>
        <TopBar title="Monde verrouillé" back={{ href: '/carte', label: 'Carte des mondes' }} />
        <p className="p-6 text-muted">Ce monde n'est pas encore ouvert. Termine le précédent d'abord.</p>
      </div>
    )
  return (
    <div className="min-h-full">
      <TopBar title={`Monde ${id} · ${meta.title}`} back={{ href: '/carte', label: 'Carte des mondes' }} />
      <main id="contenu" className="mx-auto max-w-3xl px-4 pb-12">
        <h2 className="mt-4 font-mono text-2xl font-bold">{meta.title}</h2>
        <p className="mt-1 text-muted">{meta.tagline}</p>
        <p className="mt-4 rounded-xl border border-line bg-surface-2 p-3 text-[14px] text-muted">
          Aperçu : les 10 leçons complètes (cours, pas à pas, défi, quiz, bilan) arrivent à la prochaine étape. En attendant, voici les 7 labos d'entraînement.
        </p>
        <ol className="mt-5 space-y-3">
          {Object.values(SCENARIOS).map((s, i) => {
            const done = completed.includes(s.id)
            return (
              <li key={s.id} className="line-in" style={{ animationDelay: `${i * 40}ms` }}>
                <Link href={`/labo/${s.id}`} className={`flex min-h-16 items-center gap-4 rounded-2xl border bg-surface p-4 transition hover:border-phos ${done ? 'border-phos/40' : 'border-line'}`}>
                  <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full border font-mono ${done ? 'border-phos bg-phos text-on-phos' : 'border-line text-muted'}`}>
                    {done ? <Icon name="check" size={18} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{s.title}</span>
                    <span className="block text-[14px] text-muted">
                      {s.objectives.length} objectifs{done ? ' · terminé' : ''}
                    </span>
                  </span>
                  <Icon name="chevron" className="text-muted" />
                </Link>
              </li>
            )
          })}
        </ol>
      </main>
    </div>
  )
}
