import { COMMANDS } from '../../engine'
import { useProgress } from '../../store/progress'
import { useUi } from '../../store/ui'

export function CheatSheet() {
  const learned = useProgress((s) => s.learned)
  const context = useUi((s) => s.context)
  const known = COMMANDS.filter((c) => learned.includes(c.name) && c.name !== 'clear')
  const available = COMMANDS.filter((c) => context.includes(c.name) && !learned.includes(c.name) && c.name !== 'clear')
  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-2 font-mono text-xs tracking-wider text-cyan uppercase">Déjà utilisées ({known.length})</h3>
        {known.length === 0 ? (
          <p className="text-muted">Rien pour l'instant. Chaque commande que tu réussis apparaîtra ici, avec son mode d'emploi.</p>
        ) : (
          <CmdList cmds={known} />
        )}
      </section>
      {available.length > 0 && (
        <section>
          <h3 className="mb-2 font-mono text-xs tracking-wider text-muted uppercase">Disponibles dans ce défi, pas encore essayées</h3>
          <CmdList cmds={available} dim />
        </section>
      )}
    </div>
  )
}

function CmdList({ cmds, dim }: { cmds: typeof COMMANDS; dim?: boolean }) {
  return (
    <ul className="space-y-2">
      {cmds.map((c) => (
        <li key={c.name} className={`rounded-xl border border-line p-3 ${dim ? 'opacity-80' : ''}`}>
          <p className="flex flex-wrap items-baseline gap-2">
            <code className="font-mono text-[15px] text-phos">{c.name}</code>
            {c.gameOnly && <span className="rounded border border-amber/50 px-1.5 text-[11px] text-amber">🎮 commande du jeu</span>}
          </p>
          <p className="mt-1 text-[15px] leading-snug">{c.summary}</p>
          <p className="mt-1.5 font-mono text-[13px] text-muted">
            Forme : <span className="text-ink">{c.usage}</span>
          </p>
          <p className="font-mono text-[13px] text-muted">
            Exemple : <span className="text-cyan">{c.example}</span>
          </p>
        </li>
      ))}
    </ul>
  )
}
