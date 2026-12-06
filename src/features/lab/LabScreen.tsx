import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Link } from 'wouter'
import { SCENARIOS } from '../../content/world1'
import type { ScenarioId, ScenarioObjective } from '../../content/types'
import { useProgress } from '../../store/progress'
import { useUi } from '../../store/ui'
import { TopBar } from '../../app/TopBar'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { Sheet } from '../../ui/Sheet'
import { Terminal, type TerminalHandle } from '../terminal/Terminal'
import { useSession } from '../terminal/useSession'
import { useVisualViewport } from '../terminal/useVisualViewport'
import { TreeView } from '../tree/TreeView'
import { ObjectivesPanel } from '../objectives/ObjectivesPanel'
import { LostPanel } from '../lost/LostPanel'
import { lostInfo } from '../lost/lostInfo'
import { getCapability, type SampleFn } from '../../platform/claude'

const TutorPanel = lazy(() => import('../tutor/TutorPanel').then((m) => ({ default: m.TutorPanel })))

type Panel = 'objectives' | 'tree' | 'lost' | 'tutor' | null

export default function LabScreen({ id }: { id: string }) {
  const scenario = SCENARIOS[id as ScenarioId]
  if (!scenario)
    return (
      <div>
        <TopBar title="Labo introuvable" back={{ href: '/monde/1', label: 'Monde 1' }} />
        <p className="p-6 text-muted">Ce labo n'existe pas.</p>
      </div>
    )
  return <Lab key={scenario.id} id={scenario.id} />
}

function Lab({ id }: { id: ScenarioId }) {
  const scenario = SCENARIOS[id]
  useVisualViewport()
  const decode = useProgress((s) => s.decode)
  const setDecode = useProgress((s) => s.setDecode)
  const complete = useProgress((s) => s.complete)
  const setContext = useUi((s) => s.setContext)
  const termRef = useRef<TerminalHandle>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const [toast, setToast] = useState<ScenarioObjective | null>(null)
  // null = automatique : mission dépliée tant qu'aucune commande n'a été tapée
  const [briefPref, setBriefPref] = useState<boolean | null>(null)

  const onComplete = useCallback((o: ScenarioObjective) => setToast(o), [])
  const session = useSession(scenario, onComplete)
  const allDone = session.done.every(Boolean)
  const briefOpen = briefPref ?? session.entries.length === 0
  const [sample, setSample] = useState<SampleFn | null>(null)
  const [resumeNote, setResumeNote] = useState(session.resumed)
  const [tutorUsed, setTutorUsed] = useState(false)
  const [tutorOff, setTutorOff] = useState(false)

  useEffect(() => {
    let alive = true
    void getCapability('sample').then((s) => {
      if (alive && s) setSample(() => s)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    setContext(scenario.allowed)
    return () => setContext([])
  }, [scenario, setContext])
  useEffect(() => {
    if (allDone) complete(scenario.id)
  }, [allDone, complete, scenario.id])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(t)
  }, [toast])

  const currentObj = scenario.objectives[session.current]
  const insert = (text: string) => {
    setPanel(null)
    termRef.current?.insert(text)
  }

  const objectives = <ObjectivesPanel scenarioId={scenario.id} objectives={scenario.objectives} done={session.done} current={session.current} />
  const tree = <TreeView world={session.world} history={session.history} onInsert={insert} />

  return (
    <div className="app-h flex flex-col overflow-hidden">
      <TopBar
        title={scenario.title}
        back={{ href: '/monde/1', label: 'Retour au monde 1' }}
        extra={
          <>
          {sample && !tutorOff && (
            <button type="button" onClick={() => { setTutorUsed(true); setPanel('tutor') }} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-cyan/50 px-3 text-[14px] text-cyan hover:bg-cyan/10">
              <Icon name="chat" size={18} />
              <span className="hidden sm:inline">Demande à Claude</span>
              <span className="sr-only sm:hidden">Demande à Claude</span>
            </button>
          )}
          <button type="button" onClick={() => setPanel('lost')} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber/50 px-3 text-[14px] text-amber hover:bg-amber/10">
            <Icon name="lost" size={18} />
            <span className="hidden sm:inline">Je suis perdu</span>
            <span className="sr-only sm:hidden">Je suis perdu</span>
          </button>
          </>
        }
      />

      {/* Mission repliable */}
      <div className="px-2 lg:px-4">
        <button type="button" onClick={() => setBriefPref(!briefOpen)} aria-expanded={briefOpen} className="flex min-h-11 w-full items-center gap-2 text-left font-mono text-[11px] tracking-[0.2em] text-amber uppercase">
          <Icon name="chevron" size={14} className={`transition-transform ${briefOpen ? 'rotate-90' : ''}`} /> Mission
        </button>
        {briefOpen && <p className="line-in mb-2 rounded-xl border border-amber/30 bg-amber/5 px-3 py-2 text-[15px] leading-snug">{scenario.brief}</p>}
      </div>

      {/* Objectif en cours : barre compacte (mobile / tablette) */}
      <button type="button" onClick={() => setPanel('objectives')} className="mx-2 mb-2 flex min-h-12 items-center gap-3 rounded-xl border border-phos/40 bg-surface px-3 text-left lg:hidden">
        <Icon name="target" className="shrink-0 text-phos" />
        <span className="min-w-0 flex-1 truncate text-[15px]">
          <span className="sr-only">Objectif en cours : </span>
          {allDone ? 'Tous les objectifs sont réussis !' : currentObj?.goal}
        </span>
        <span className="shrink-0 font-mono text-xs text-muted">
          {session.done.filter(Boolean).length}/{scenario.objectives.length}
        </span>
      </button>

      <main id="contenu" className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3 px-2 pb-2 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)_minmax(240px,300px)] lg:px-4 lg:pb-4">
        <aside className="hidden min-h-0 overflow-y-auto rounded-2xl border border-line bg-surface/70 p-3 lg:block" aria-label="Objectifs">
          <h2 className="mb-3 font-mono text-xs tracking-[0.2em] text-phos uppercase">Objectifs</h2>
          {objectives}
        </aside>

        <div className="flex min-h-0 min-w-0 flex-col gap-2">
          {resumeNote && (
            <div className="line-in flex flex-wrap items-center gap-2 rounded-xl border border-cyan/40 bg-cyan/5 px-3 py-1.5 text-[14px]">
              <Icon name="cloud" size={18} className="text-cyan" />
              <span className="flex-1">Tu reprends là où tu t'étais arrêté.</span>
              <button type="button" onClick={() => setResumeNote(false)} className="min-h-11 rounded-lg px-2 text-muted hover:text-ink">
                OK
              </button>
              <button
                type="button"
                onClick={() => {
                  session.reset()
                  setResumeNote(false)
                }}
                className="min-h-11 rounded-lg border border-line px-3 hover:border-amber hover:text-amber"
              >
                Recommencer à zéro
              </button>
            </div>
          )}
          {allDone && (
            <div className="line-in flex flex-wrap items-center gap-3 rounded-2xl border border-phos bg-phos/10 p-3">
              <Icon name="check" className="text-phos" />
              <p className="flex-1 text-[15px]">
                <strong>Défi réussi.</strong> Tu as compris ce que tu as fait : c'est ça, le métier.
              </p>
              <Link href="/monde/1" className="inline-flex min-h-11 items-center rounded-xl bg-phos px-4 font-semibold text-on-phos">
                Continuer
              </Link>
            </div>
          )}
          <Terminal ref={termRef} session={session} allowed={scenario.allowed} hostname={session.world.hostname} decode={decode} onToggleDecode={() => setDecode(!decode)} />
          <div className="flex gap-2 lg:hidden">
            <Button className="flex-1" icon="tree" onClick={() => setPanel('tree')}>
              Arbre
            </Button>
            <Button className="flex-1" icon="target" onClick={() => setPanel('objectives')}>
              Objectifs & indices
            </Button>
          </div>
        </div>

        <aside className="hidden min-h-0 overflow-y-auto rounded-2xl border border-line bg-surface/70 p-3 lg:block" aria-label="Arbre des fichiers">
          <h2 className="mb-3 font-mono text-xs tracking-[0.2em] text-phos uppercase">Arbre</h2>
          {tree}
        </aside>
      </main>

      <AnimatePresence>
        {toast && (
          <m.div
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.25, 1, 0.5, 1] }}
            className="pointer-events-none fixed inset-x-3 top-16 z-40 mx-auto max-w-md rounded-2xl border border-phos bg-surface p-3 shadow-[0_0_40px_var(--c-glow)]"
          >
            <p className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-phos uppercase">
              <Icon name="check" size={16} /> Objectif réussi · +{toast.xp} XP
            </p>
            <p className="mt-1 text-[15px] leading-snug">{toast.why}</p>
          </m.div>
        )}
      </AnimatePresence>

      <Sheet open={panel === 'objectives'} onClose={() => setPanel(null)} title="Objectifs & indices">
        {objectives}
      </Sheet>
      <Sheet open={panel === 'tree'} onClose={() => setPanel(null)} title="Arbre des fichiers">
        {tree}
      </Sheet>
      {sample && (
        <Sheet open={panel === 'tutor'} onClose={() => setPanel(null)} title="Demande à Claude">
          <Suspense fallback={<p className="text-muted">Chargement…</p>}>
            {tutorUsed && <TutorPanel sample={sample} scenario={scenario} session={session} onUnavailable={() => setTutorOff(true)} />}
          </Suspense>
        </Sheet>
      )}
      <Sheet open={panel === 'lost'} onClose={() => setPanel(null)} title="Je suis perdu">
        <LostPanel
          info={lostInfo(session.world, currentObj)}
          onRun={(c) => {
            setPanel(null)
            session.submit(c)
          }}
        />
      </Sheet>
    </div>
  )
}
