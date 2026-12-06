import { describe, expect, it } from 'vitest'
import { closest, levenshtein } from '../../src/engine'

describe('levenshtein', () => {
  it('calcule les distances classiques', () => {
    expect(levenshtein('chat', 'chat')).toBe(0)
    expect(levenshtein('grpe', 'grep')).toBe(1) // inversion de 2 lettres voisines = 1
    expect(levenshtein('grap', 'grep')).toBe(1)
    expect(levenshtein('kitten', 'sitting')).toBe(3)
    expect(levenshtein('', 'abc')).toBe(3)
  })
})

describe('closest', () => {
  const cmds = ['ls', 'cd', 'cat', 'grep', 'find', 'chmod', 'crontab', 'whoami']
  it('propose la commande proche', () => {
    expect(closest('gerp', cmds)).toBe('grep')
    expect(closest('chomd', cmds)).toBe('chmod')
    expect(closest('whoamii', cmds)).toBe('whoami')
    expect(closest('sl', cmds)).toBe('ls')
  })
  it('ne propose rien si trop loin', () => {
    expect(closest('bonjour', cmds)).toBeUndefined()
  })
  it('propose toujours une simple différence de casse', () => {
    expect(closest('secret.txt', ['Secret.txt', 'autre'])).toBe('Secret.txt')
  })
})
