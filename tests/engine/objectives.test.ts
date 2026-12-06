import { describe, expect, it } from 'vitest'
import { firstIndex, isDone, lastAnswer, normalizeAnswer, type Objective } from '../../src/engine'
import { labo, play } from './helpers'

describe('normalizeAnswer', () => {
  it('ignore casse, accents, guillemets et espaces', () => {
    expect(normalizeAnswer('  « Orchidée-42 » ')).toBe('orchidee-42')
  })
})

describe('objectifs', () => {
  const p = play(labo(), ['ls', 'cd docs', 'cat a.txt', 'reponse kiwi', 'chmod 600 a.txt'])

  it('ran avec motif sur les arguments', () => {
    expect(isDone({ type: 'ran', cmd: 'cd', args: 'docs' }, p.history)).toBe(true)
    expect(isDone({ type: 'ran', cmd: 'cd', args: 'tmp' }, p.history)).toBe(false)
  })
  it('event avec where', () => {
    expect(firstIndex({ type: 'event', event: 'read', where: { path: '/home/coco/docs/a.txt' } }, p.history)).toBe(2)
  })
  it('state', () => {
    expect(firstIndex({ type: 'state', path: '/home/coco/docs/a.txt', mode: 0o600 }, p.history)).toBe(4)
    expect(isDone({ type: 'state', path: '/nexiste/pas', exists: false }, p.history)).toBe(true)
  })
  it('answer', () => {
    expect(isDone({ type: 'answer', accept: ['KIWI'] }, p.history)).toBe(true)
    expect(lastAnswer(p.history)).toBe('kiwi')
  })
  it('seq respecte l\'ordre, all non', () => {
    const a: Objective = { type: 'ran', cmd: 'cat' }
    const b: Objective = { type: 'ran', cmd: 'ls' }
    expect(isDone({ type: 'seq', of: [b, a] }, p.history)).toBe(true)
    expect(isDone({ type: 'seq', of: [a, b] }, p.history)).toBe(false)
    expect(isDone({ type: 'all', of: [a, b] }, p.history)).toBe(true)
  })
  it('any', () => {
    expect(isDone({ type: 'any', of: [{ type: 'ran', cmd: 'kill' }, { type: 'ran', cmd: 'ls' }] }, p.history)).toBe(true)
  })
  it('where numérique « >0 »', () => {
    const q = play(labo(), ['grep -r pomme /home/coco', 'grep -r banane /home/coco'])
    expect(firstIndex({ type: 'event', event: 'grep', where: { matches: '>0' } }, q.history)).toBe(0)
    expect(firstIndex({ type: 'event', event: 'grep', where: { matches: '>5' } }, q.history)).toBe(-1)
  })
  it('les mots de passe tapés ne sont pas conservés dans l\'historique', () => {
    const q = play(labo(), ['su alice', 'alice-pass-fictif'])
    expect(q.history[1]?.input).toBe('••••')
    expect(q.history[1]?.commands).toEqual([])
  })
})
