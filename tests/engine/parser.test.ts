import { describe, expect, it } from 'vitest'
import { normalize, parse } from '../../src/engine'

describe('normalize', () => {
  it('remplace les guillemets typographiques du mobile', () => {
    expect(normalize('grep “Failed” ‘x’')).toBe('grep "Failed" \'x\'')
  })
  it('remplace les tirets longs (–la) et les espaces insécables', () => {
    expect(normalize('ls –la')).toBe('ls -la')
  })
})

describe('parse', () => {
  it('écrase les espaces multiples et met le nom de commande en minuscules', () => {
    const p = parse('  LS    -la    /home  ')
    expect(p.segments[0]).toMatchObject({ name: 'ls', rawName: 'LS', args: ['-la', '/home'] })
  })
  it('garde un texte entre guillemets comme un seul mot', () => {
    expect(parse('grep "Failed password" auth.log').segments[0]?.args).toEqual(['Failed password', 'auth.log'])
  })
  it('découpe les tubes', () => {
    const p = parse('cat a | grep b|wc -l')
    expect(p.segments.map((s) => s.name)).toEqual(['cat', 'grep', 'wc'])
  })
  it('ne coupe pas sur un | entre guillemets', () => {
    expect(parse('grep "a|b" f').segments).toHaveLength(1)
  })
  it('repère les symboles non gérés hors guillemets', () => {
    expect(parse('cat a > b').unsupported).toBe('>')
    expect(parse('grep ">" f').unsupported).toBeUndefined()
  })
  it('repère un guillemet non fermé', () => {
    expect(parse('grep "abc').unclosedQuote).toBe(true)
  })
  it('ligne vide = aucun segment', () => {
    expect(parse('   ').segments).toHaveLength(0)
  })
})
