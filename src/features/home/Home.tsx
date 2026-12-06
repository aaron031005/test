import { useState } from 'react'
import { useLocation } from 'wouter'
import { useProgress } from '../../store/progress'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'

const BOOT = ['initialisation du poste de commandement', 'chargement du labo simulé', 'vérification : aucune connexion à un vrai système', 'prêt']

export function Home() {
  const accepted = useProgress((s) => s.charterAccepted)
  const accept = useProgress((s) => s.acceptCharter)
  const [checked, setChecked] = useState(false)
  const [, go] = useLocation()

  return (
    <main id="contenu" className="relative mx-auto flex min-h-full max-w-5xl flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10">
      {/* Séquence de démarrage */}
      <div className="font-mono text-[12.5px] text-muted" aria-hidden>
        {BOOT.map((l, i) => (
          <p key={l} className="boot" style={{ animationDelay: `${i * 260}ms` }}>
            <span className="text-phos">{i === BOOT.length - 1 ? '■' : '›'}</span> {l}
            {i < BOOT.length - 1 && <span className="text-phos"> … ok</span>}
          </p>
        ))}
      </div>

      <section className="mt-10 grid flex-1 items-center gap-10 md:grid-cols-[1.25fr_1fr]">
        <div className="line-in" style={{ animationDelay: '1.1s' }}>
          <p className="font-mono text-xs tracking-[0.3em] text-phos uppercase">Cybersécurité · de A à Z · en français</p>
          <h1 className="glow-text mt-3 font-mono text-[clamp(2.6rem,11vw,5.5rem)] leading-[0.95] font-bold tracking-tight">
            Cyber
            <br />
            Quête<span className="caret text-phos">_</span>
          </h1>
          <p className="mt-6 max-w-[34ch] text-[18px] leading-relaxed text-ink/90">
            Apprends comme avec un vrai prof : tu comprends <em className="text-phos not-italic">pourquoi</em>, puis tu pratiques dans un terminal 100&nbsp;% simulé. Tu ne peux rien casser.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2 font-mono text-[12px] text-muted">
            {['cours illustré', 'pas à pas', 'défis à indices', 'quiz expliqués'].map((t) => (
              <li key={t} className="rounded-full border border-line px-3 py-1">
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="line-in rounded-2xl border border-line bg-surface/90 p-5 shadow-[0_30px_80px_-40px_var(--c-glow)]" style={{ animationDelay: '1.35s' }}>
          <h2 className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-amber uppercase">
            <Icon name="shield" size={16} /> La charte
          </h2>
          <ol className="mt-4 space-y-3 text-[16px] leading-snug">
            <li>
              <strong className="text-ink">Autorisation d'abord.</strong> <span className="text-muted">Tester un système, c'est avec l'accord de son propriétaire. Sinon c'est illégal.</span>
            </li>
            <li>
              <strong className="text-ink">Jamais contre un système qui ne t'appartient pas.</strong>
            </li>
            <li>
              <strong className="text-ink">Pratique réelle :</strong> <span className="text-muted">tes machines, CTF, TryHackMe, HackTheBox.</span>
            </li>
          </ol>
          {accepted ? (
            <Button variant="primary" className="mt-6 w-full" icon="map" onClick={() => go('/carte')}>
              Reprendre la quête
            </Button>
          ) : (
            <>
              <label className="mt-5 flex min-h-11 cursor-pointer items-start gap-3 text-[15px]">
                <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1 size-5 accent-[var(--c-phos)]" />
                <span>J'ai compris et je m'engage à respecter cette charte.</span>
              </label>
              <Button
                variant="primary"
                className="mt-4 w-full"
                disabled={!checked}
                onClick={() => {
                  accept()
                  go('/carte')
                }}
              >
                Entrer dans le poste de commandement
              </Button>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
