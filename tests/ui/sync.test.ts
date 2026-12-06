import { describe, expect, it } from 'vitest'
import { DEFAULT_PROGRESS, mergeProgress, migrate } from '../../src/store/repo'
import { CANCEL, replay } from '../../src/features/terminal/useSession'
import { buildContext, buildInput, TUTOR_RULES } from '../../src/features/tutor/prompt'
import { SCENARIOS } from '../../src/content/world1'
import { firstIndex } from '../../src/engine'

const base = () => migrate(null)

describe('sauvegarde : fusion appareil + compte', () => {
  it('ne perd aucun acquis', () => {
    const local = { ...base(), charterAccepted: true, learned: ['ls', 'cd'], completed: ['arbre'], hints: { 'a:1': 2 }, labs: { coffre: ['ls'] } }
    const remote = { ...base(), theme: 'light' as const, learned: ['cat'], completed: ['coffre'], hints: { 'a:1': 1, 'b:1': 3 }, labs: { coffre: ['ls', 'cd /'] } }
    const m = mergeProgress(local, remote)
    expect(m.charterAccepted).toBe(true)
    expect(m.theme).toBe('light')
    expect(new Set(m.learned)).toEqual(new Set(['ls', 'cd', 'cat']))
    expect(new Set(m.completed)).toEqual(new Set(['arbre', 'coffre']))
    expect(m.hints).toEqual({ 'a:1': 2, 'b:1': 3 })
    expect(m.labs.coffre).toEqual(['ls', 'cd /'])
  })
  it('sans sauvegarde distante, garde cet appareil', () => {
    const local = { ...base(), learned: ['ls'] }
    expect(mergeProgress(local, null)).toBe(local)
  })
  it('nettoie des données abîmées', () => {
    const m = migrate({ theme: 'rose', learned: ['ls', 3], hints: { x: 9, y: 2 }, labs: { a: 'nope', b: ['pwd'] } })
    expect(m).toMatchObject({ theme: 'dark', learned: ['ls'], hints: { y: 2 }, labs: { b: ['pwd'] } })
    expect(migrate(null)).toEqual(DEFAULT_PROGRESS)
  })
})

describe('reprise d\'un labo', () => {
  for (const sc of Object.values(SCENARIOS)) {
    it(`${sc.id} : rejouer la solution termine le labo`, () => {
      const s = replay(sc, sc.solution)
      expect(sc.objectives.every((o) => firstIndex(o.check, s.history) !== -1)).toBe(true)
    })
  }
  it('une invite annulée ne mange pas la commande suivante', () => {
    const sc = SCENARIOS.coffre
    const s = replay(sc, ['su', CANCEL, 'pwd'])
    expect(s.world.pending).toBeFalsy()
    expect(s.entries.at(-1)?.input).toBe('pwd')
  })
})

describe('tuteur Claude', () => {
  const sc = SCENARIOS.arbre
  const ctx = buildContext({ scenario: sc, current: 0, done: sc.objectives.map(() => false), hintsSeen: sc.objectives.map(() => 0), cwd: '/home/eleve', user: 'eleve', entries: [] })
  it('ne reçoit jamais la solution du scénario', () => {
    const long = sc.solution.filter((l) => l.length > 6)
    for (const l of long) expect(ctx).not.toContain(l)
  })
  it('indique le niveau d\'indice vu', () => {
    expect(ctx).toContain('0/3')
    expect(ctx).toContain('PAS encore vu')
  })
  it('les règles restent en tête et le dernier message vient de l\'élève', () => {
    const input = buildInput(TUTOR_RULES, ctx, [{ role: 'user', content: 'aide' }, { role: 'assistant', content: 'ok' }, { role: 'user', content: 'encore' }])
    expect(input[0]?.content).toBe(TUTOR_RULES)
    expect(input.at(-1)?.role).toBe('user')
    expect(input.at(-1)?.content).toContain('encore')
    expect(input.at(-1)?.content).toContain('<contexte>')
  })
  it('les règles interdisent de donner la réponse', () => {
    expect(TUTOR_RULES).toMatch(/JAMAIS la commande exacte/)
  })
})
