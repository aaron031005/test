import { lazy, Suspense, useEffect } from 'react'
import { Route, Router, Switch, Redirect } from 'wouter'
import { useHashLocation } from 'wouter/use-hash-location'
import { LazyMotion, MotionConfig } from 'motion/react'
import { useProgress } from '../store/progress'
import { useUi } from '../store/ui'
import { Sheet } from '../ui/Sheet'
import { Home } from '../features/home/Home'
import { MapScreen } from '../features/map/MapScreen'

const WorldScreen = lazy(() => import('../features/map/WorldScreen'))
const LabScreen = lazy(() => import('../features/lab/LabScreen'))
const CheatSheet = lazy(() => import('../features/reference/CheatSheet').then((m) => ({ default: m.CheatSheet })))
const Lexicon = lazy(() => import('../features/reference/Lexicon').then((m) => ({ default: m.Lexicon })))

/** Version artefact / iPad : navigation par # (pas de serveur pour réécrire les adresses). */
const HASH = import.meta.env.VITE_HASH_ROUTER === '1'

const loadFeatures = () => import('./motionFeatures').then((m) => m.default)

export function Loading() {
  return (
    <div className="app-h flex items-center justify-center font-mono text-sm text-muted" role="status">
      <span className="caret mr-1 text-phos">▌</span> chargement…
    </div>
  )
}

export function App() {
  const theme = useProgress((s) => s.theme)
  const accepted = useProgress((s) => s.charterAccepted)
  const sheet = useUi((s) => s.sheet)
  const open = useUi((s) => s.open)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#07090A' : '#F4F5F0')
  }, [theme])

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadFeatures} strict>
        <a href="#contenu" className="sr-only-focusable fixed top-2 left-2 z-50 rounded-lg bg-phos px-3 py-2 text-on-phos">
          Aller au contenu
        </a>
        <Router hook={HASH ? useHashLocation : undefined}>
        <Suspense fallback={<Loading />}>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/carte">{accepted ? <MapScreen /> : <Redirect to="/" />}</Route>
            <Route path="/monde/:id">{(p) => (accepted ? <WorldScreen id={Number(p.id)} /> : <Redirect to="/" />)}</Route>
            <Route path="/labo/:id">{(p) => (accepted ? <LabScreen id={p.id} /> : <Redirect to="/" />)}</Route>
            <Route>
              <Redirect to="/" />
            </Route>
          </Switch>
        </Suspense>
        </Router>
        <Sheet open={sheet === 'cheat'} onClose={() => open(null)} title="Aide-mémoire">
          <Suspense fallback={<p className="text-muted">Chargement…</p>}>{sheet === 'cheat' && <CheatSheet />}</Suspense>
        </Sheet>
        <Sheet open={sheet === 'lexicon'} onClose={() => open(null)} title="Lexique">
          <Suspense fallback={<p className="text-muted">Chargement…</p>}>{sheet === 'lexicon' && <Lexicon />}</Suspense>
        </Sheet>
      </LazyMotion>
    </MotionConfig>
  )
}
