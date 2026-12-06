import { describe, expect, it } from 'vitest'
import { firstIndex, isDone, methodScore, run } from '../../src/engine'
import { SCENARIOS } from '../../src/content/world1/scenarios'
import { BOSS_STEPS } from '../../src/content/world1/scenarios/incident'
import { play } from './helpers'

const all = Object.values(SCENARIOS)

describe.each(all.map((s) => [s.id, s] as const))('scénario « %s »', (_id, s) => {
  it('est résolvable de bout en bout par sa solution', () => {
    const p = play(s.world(), s.solution, s.allowed)
    for (const o of s.objectives) expect(isDone(o.check, p.history), `objectif ${o.id}`).toBe(true)
  })

  it('la solution ne produit aucune erreur', () => {
    const p = play(s.world(), s.solution, s.allowed)
    p.results.forEach((r, i) => expect(r.error, `ligne « ${s.solution[i]} »`).toBeUndefined())
  })

  it('aucun objectif n\'est déjà rempli au départ', () => {
    const p = play(s.world(), ['help'], s.allowed)
    for (const o of s.objectives) expect(isDone(o.check, p.history), `objectif ${o.id}`).toBe(false)
  })

  it('les objectifs sont atteints dans l\'ordre proposé', () => {
    const p = play(s.world(), s.solution, s.allowed)
    const idx = s.objectives.map((o) => firstIndex(o.check, p.history))
    expect([...idx].sort((a, b) => a - b)).toEqual(idx)
  })

  it('chaque objectif a un but, un pourquoi, 3 indices et de l\'XP', () => {
    for (const o of s.objectives) {
      expect(o.goal.length).toBeGreaterThan(10)
      expect(o.why.length).toBeGreaterThan(20)
      expect(o.hints).toHaveLength(3)
      o.hints.forEach((h) => expect(h.length).toBeGreaterThan(5))
      expect(o.xp).toBeGreaterThan(0)
    }
  })

  it('l\'indice 3 a des trous : il ne donne jamais la solution brute', () => {
    for (const o of s.objectives) expect(o.hints[2], o.id).toMatch(/_|\.\.\./)
  })

  it('la solution n\'utilise que des commandes débloquées', () => {
    const p = play(s.world(), s.solution, s.allowed)
    p.results.forEach((r) => expect(r.errorCode).not.toBe('ELOCKED'))
  })

  it('toute erreur provoquée par une mauvaise frappe est expliquée (tip cause + étapes)', () => {
    const bad = ['lss', 'cat introuvable.txt', 'cd nulle-part', 'grep', 'chmod', 'su inconnu', 'kill', 'ufw', 'cat /root/x', 'cd /root', 'ls -z', 'cat a > b', 'login root', 'sudo ls', 'ls |']
    for (const line of bad) {
      const r = run(s.world(), line, { allowed: s.allowed }).result
      if (r.error) {
        expect(r.tip?.cause, line).toBeTruthy()
        expect(r.tip?.next.length, line).toBeGreaterThan(0)
      }
    }
  })

  it('tous les secrets sont manifestement fictifs', () => {
    const w = s.world()
    for (const [name, a] of Object.entries(w.accounts)) {
      if (a.password.startsWith('\u0000')) continue
      expect(a.password.toLowerCase(), name).toMatch(/fictif|fictive|azerty/)
    }
  })
})

describe('robustesse des scénarios', () => {
  it('processus : tuer avant de couper la persistance reste résolvable', () => {
    const s = SCENARIOS.processus
    const lines = ['ps aux', 'reponse kworkerd', 'su', 'Labo-Root-Fictif-9', 'kill 4242']
    const p1 = play(s.world(), lines, s.allowed)
    const reborn = p1.world.processes.find((x) => x.command.includes('kworkerd'))!
    expect(reborn.pid).not.toBe(4242)
    const p2 = play(p1.world, ['crontab -u www-data -l', 'crontab -u www-data -r', `kill ${reborn.pid}`, 'ps aux'], s.allowed)
    const history = [...p1.history, ...p2.history]
    for (const o of s.objectives) expect(isDone(o.check, history), o.id).toBe(true)
  })

  it('coffre : la mauvaise réponse ne valide pas', () => {
    const s = SCENARIOS.coffre
    const p = play(s.world(), ['reponse ORCHIDEE-41'], s.allowed)
    expect(isDone(s.objectives.at(-1)!.check, p.history)).toBe(false)
  })

  it('réponses tolérantes (casse, accents, guillemets)', () => {
    const s = SCENARIOS.coffre
    const p = play(s.world(), ['reponse "orchidée-42"'], s.allowed)
    expect(isDone(s.objectives.at(-1)!.check, p.history)).toBe(true)
  })

  it('partage : su avant d\'avoir trouvé le mot de passe échoue proprement', () => {
    const s = SCENARIOS.partage
    const p = play(s.world(), ['su admin', 'admin'], s.allowed)
    expect(p.results[1]?.errorCode).toBe('EAUTH')
    expect(p.world.user).toBe('coco')
  })
})

describe('boss : score de méthode', () => {
  const s = SCENARIOS.incident
  const steps = Object.values(BOSS_STEPS)

  it('la méthode dans l\'ordre donne 100 %', () => {
    const p = play(s.world(), s.solution, s.allowed)
    expect(methodScore(steps, p.history).score).toBe(1)
  })

  it('bloquer en premier et tuer avant la persistance fait baisser le score', () => {
    const lines = [
      'su',
      'Astreinte-Fictive-2026',
      'ufw deny from 203.0.113.66',
      'kill 6666',
      'grep "Accepted" /var/log/auth.log',
      'reponse 203.0.113.66',
      'reponse stagiaire',
      'crontab -u stagiaire -r',
    ]
    const p1 = play(s.world(), lines, s.allowed)
    const pid = p1.world.processes.find((x) => x.command.includes('sshd-helper'))!.pid
    const p2 = play(p1.world, [`kill ${pid}`, 'chmod 700 /opt/maintenance.sh', 'passwd stagiaire', 'Phrase-Fictive-Longue', 'Phrase-Fictive-Longue'], s.allowed)
    const { score } = methodScore(steps, [...p1.history, ...p2.history])
    expect(score).toBeLessThan(1)
    expect(score).toBeGreaterThan(0)
  })

  it('aucune étape = 0', () => {
    expect(methodScore(steps, play(s.world(), ['ls'], s.allowed).history).score).toBe(0)
  })
})
