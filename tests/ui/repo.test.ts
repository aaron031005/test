import { describe, expect, it } from 'vitest'
import { createLocalRepo } from '../../src/store/localRepo'
import { DEFAULT_PROGRESS } from '../../src/store/repo'

function memory() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

describe('progression locale', () => {
  it('sauvegarde et recharge', () => {
    const repo = createLocalRepo(memory())
    repo.save({ ...DEFAULT_PROGRESS, learned: ['ls'], theme: 'light' })
    expect(repo.load()).toMatchObject({ learned: ['ls'], theme: 'light' })
  })
  it('résiste à des données corrompues', () => {
    const mem = memory()
    mem.setItem('cyber-quete:v1', '{pas du json')
    expect(createLocalRepo(mem).load()).toEqual(DEFAULT_PROGRESS)
  })
  it('complète les champs manquants d\'une ancienne sauvegarde', () => {
    const mem = memory()
    mem.setItem('cyber-quete:v1', JSON.stringify({ charterAccepted: true }))
    expect(createLocalRepo(mem).load()).toMatchObject({ charterAccepted: true, decode: true, hints: {} })
  })
})
