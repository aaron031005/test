import { describe, expect, it } from 'vitest'
import { buildTree, revealedPaths, type TreeItem } from '../../src/features/tree/buildTree'
import { lostInfo } from '../../src/features/lost/lostInfo'
import { SCENARIOS } from '../../src/content/world1/scenarios'
import { labo, play } from '../engine/helpers'

const find = (t: TreeItem, path: string): TreeItem | undefined => {
  if (t.path === path) return t
  for (const c of t.children ?? []) {
    const f = find(c, path)
    if (f) return f
  }
}

describe('arbre', () => {
  it('cache les fichiers cachés tant qu\'ils ne sont pas découverts', () => {
    const s = SCENARIOS.coffre
    const before = buildTree(s.world(), new Set())
    expect(find(before, '/home/coco/.coffre')).toBeUndefined()
    expect(find(before, '/home/coco/notes')).toBeDefined()
    const p = play(s.world(), ['ls -a'], s.allowed)
    const after = buildTree(p.world, revealedPaths(p.history))
    expect(find(after, '/home/coco/.coffre')?.hidden).toBe(true)
  })
  it('find révèle aussi les cachés trouvés', () => {
    const p = play(labo(), ['find /home/coco -name "x.txt"'])
    expect(find(buildTree(p.world, revealedPaths(p.history)), '/home/coco/.cache/x.txt')).toBeDefined()
  })
  it('marque le dossier courant et le chemin qui y mène', () => {
    const p = play(labo(), ['cd docs'])
    const t = buildTree(p.world, revealedPaths(p.history))
    expect(find(t, '/home/coco/docs')?.isCwd).toBe(true)
    expect(find(t, '/home')?.onCwdPath).toBe(true)
    expect(find(t, '/var')?.onCwdPath).toBe(false)
  })
  it('verrouille les dossiers interdits et n\'expose pas leur contenu', () => {
    const t = buildTree(labo(), new Set())
    const alice = find(t, '/home/alice')!
    expect(alice.locked).toBe(true)
    expect(alice.children).toBeUndefined()
    const asRoot = play(labo(), ['su', 'root-pass-fictif']).world
    expect(find(buildTree(asRoot, new Set()), '/home/alice')?.locked).toBe(false)
  })
})

describe('je suis perdu', () => {
  it('donne lieu, identité, contenu visible et objectif reformulé', () => {
    const s = SCENARIOS.coffre
    const info = lostInfo(s.world(), s.objectives[1])
    expect(info.cwd).toBe('/home/coco')
    expect(info.cwd).toBe(info.home)
    expect(info.user).toBe('coco')
    expect(info.here?.map((f) => f.name)).toEqual(['notes', 'mission.txt'])
    expect(info.objective?.idea).toBe(s.objectives[1]!.hints[0])
    expect(info.objective).not.toHaveProperty('why') // le « pourquoi » révèle souvent la réponse
  })
  it('signale un dossier qu\'on ne peut pas lister', () => {
    const w = labo()
    w.cwd = '/home/alice'
    expect(lostInfo(w).here).toBeNull()
  })
})
