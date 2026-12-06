import { createWorld } from '../../../engine'
import type { Objective } from '../../../engine'
import type { Scenario } from '../../types'
import { authLog, interleave, times } from './logs'

export const BOSS_IP = '203.0.113.66'

const incidentLog = authLog(
  [
    { kind: 'accept', user: 'coco', ip: '192.0.2.10' },
    ...interleave(times(27, { kind: 'fail-user', user: 'stagiaire', ip: BOSS_IP }), [{ kind: 'cron' }, { kind: 'fail-invalid', user: 'test', ip: '198.51.100.23' }]),
    { kind: 'accept', user: 'stagiaire', ip: BOSS_IP },
    { kind: 'cron' },
  ],
  'srv-prod',
  3 * 60 + 40,
)

/** Étapes de la méthode de réponse à incident, dans l'ordre attendu (score « méthode »). */
export const BOSS_STEPS: Record<string, Objective> = {
  comprendre: { type: 'all', of: [{ type: 'answer', accept: [BOSS_IP] }, { type: 'answer', accept: ['stagiaire'] }] },
  persistance: { type: 'cron', user: 'stagiaire', empty: true },
  tuer: { type: 'process', command: 'sshd-helper', running: false },
  porte: {
    type: 'any',
    of: [0o755, 0o750, 0o700].map((mode) => ({ type: 'state', path: '/opt/maintenance.sh', mode }) as Objective),
  },
  secret: { type: 'event', event: 'passwd', where: { user: 'stagiaire' } },
  bloquer: { type: 'firewall', denies: BOSS_IP },
}

export const incident: Scenario = {
  id: 'incident',
  title: 'BOSS — Incident en direct sur srv-prod',
  brief:
    'Alerte à 03:52 : le serveur « srv-prod » (fictif) envoie du trafic bizarre. Tu es d\'astreinte. Suis la méthode : comprendre → couper la persistance → tuer → fermer la porte → changer le secret → bloquer → vérifier. Mot de passe root d\'astreinte (fictif) : Astreinte-Fictive-2026',
  allowed: ['help', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'grep', 'find', 'sort', 'uniq', 'wc', 'head', 'tail', 'chmod', 'su', 'exit', 'ps', 'kill', 'crontab', 'passwd', 'ufw', 'reponse', 'clear'],
  world: () =>
    createWorld({
      hostname: 'srv-prod',
      user: 'coco',
      accounts: {
        coco: { password: 'coco-fictif-6', groups: ['coco', 'adm'] },
        root: { password: 'Astreinte-Fictive-2026' },
        stagiaire: { password: 'azerty' },
      },
      fs: {
        '/var/log/auth.log': { owner: 'root', group: 'adm', mode: 0o640, content: incidentLog },
        '/home/stagiaire/.local/': { owner: 'stagiaire', mode: 0o755 },
        '/home/stagiaire/.local/.x/': { owner: 'stagiaire', mode: 0o755 },
        '/home/stagiaire/.local/.x/sshd-helper': {
          owner: 'stagiaire',
          mode: 0o755,
          content: '#!/bin/sh\n# (SIMULATION) programme de l\'attaquant, nommé comme un service légitime pour passer inaperçu\n',
        },
        '/opt/maintenance.sh': {
          owner: 'root',
          mode: 0o777,
          content:
            '#!/bin/sh\n# script de maintenance lancé par root toutes les heures\napt-get autoclean\n# ligne ajoutée par l\'attaquant (simulation, inoffensive) :\n# « télécharge et lance un script depuis 203.0.113.66 »\n',
        },
      },
      processes: [
        { pid: 812, user: 'www-data', cpu: 0.4, command: '/usr/sbin/apache2 -k start' },
        { pid: 1337, user: 'coco', cpu: 0.0, command: '-bash' },
        { pid: 6666, user: 'stagiaire', cpu: 88.1, command: '/home/stagiaire/.local/.x/sshd-helper', intruder: true, respawnBy: 'boss-1' },
      ],
      crontabs: {
        root: [{ id: 'root-1', schedule: '0 * * * *', command: '/opt/maintenance.sh' }],
        stagiaire: [{ id: 'boss-1', schedule: '*/5 * * * *', command: '/home/stagiaire/.local/.x/sshd-helper', malicious: true }],
      },
    }),
  objectives: [
    {
      id: 'comprendre',
      goal: 'Comprendre : quelle IP est entrée, et avec quel compte ? (deux réponses)',
      why: 'On ne répare pas ce qu\'on n\'a pas compris. Le journal raconte l\'attaque : beaucoup d\'échecs, puis UNE réussite.',
      hints: [
        'Une intrusion réussie laisse une trace « Accepted » dans le journal.',
        'grep sur /var/log/auth.log, puis deux fois reponse.',
        'Tape : grep "Accepted" /var/log/auth.log puis reponse ___.___.___.__ et reponse _________',
      ],
      check: BOSS_STEPS.comprendre!,
      xp: 30,
    },
    {
      id: 'persistance',
      goal: 'Couper la persistance de l\'attaquant.',
      why: 'Si on tue d\'abord, la tâche planifiée relance le programme toutes les 5 minutes.',
      hints: ['Deviens root, puis regarde les tâches planifiées du compte compromis.', 'crontab -u compte -l pour voir, -r pour supprimer.', 'Tape : su, puis crontab -u _________ -r'],
      check: BOSS_STEPS.persistance!,
      xp: 30,
    },
    {
      id: 'tuer',
      goal: 'Tuer le programme de l\'attaquant.',
      why: 'Son nom imite un service légitime (sshd), mais il tourne depuis un dossier caché du stagiaire et mange le processeur.',
      hints: ['Cherche le processus qui consomme le plus.', 'ps aux pour le PID, kill pour l\'arrêter.', 'Tape : kill ____'],
      check: BOSS_STEPS.tuer!,
      xp: 30,
    },
    {
      id: 'porte',
      goal: 'Fermer la porte : un script lancé par root est modifiable par tout le monde. Corrige ses droits.',
      why: 'Un fichier exécuté par root et inscriptible par tous = n\'importe qui devient root. C\'est la porte que l\'attaquant a utilisée pour monter en privilèges.',
      hints: [
        'Regarde ce que root lance automatiquement, puis les droits de ce script.',
        'crontab -l (en root) puis ls -l /opt. 777 = tout le monde peut écrire.',
        'Tape : chmod 7__ /opt/maintenance.sh (personne d\'autre que root ne doit écrire)',
      ],
      check: BOSS_STEPS.porte!,
      xp: 30,
    },
    {
      id: 'secret',
      goal: 'Changer le secret du compte compromis.',
      why: 'Son mot de passe a été deviné : tant qu\'il reste le même, l\'attaquant peut revenir.',
      hints: ['Le compte compromis a un mot de passe trop faible.', 'passwd suivi du compte (en root).', 'Tape : passwd _________ puis un mot de passe de 8 caractères ou plus, deux fois'],
      check: BOSS_STEPS.secret!,
      xp: 30,
    },
    {
      id: 'bloquer',
      goal: 'Bloquer l\'adresse de l\'attaquant au pare-feu.',
      why: 'On ferme la route qu\'il a utilisée. Simplifié : en vrai, un attaquant peut changer d\'IP, d\'où les étapes précédentes.',
      hints: ['Le pare-feu s\'appelle ufw.', 'ufw deny from suivi de l\'IP.', 'Tape : ufw deny from ___.___.___.__'],
      check: BOSS_STEPS.bloquer!,
      xp: 30,
    },
    {
      id: 'verifier',
      goal: 'Vérifier : plus de processus suspect, et le pare-feu est bien actif avec ta règle.',
      why: 'Une réponse à incident se termine par une preuve, pas par une supposition.',
      hints: ['Deux photos : les processus, et l\'état du pare-feu.', 'ps aux et ufw status.', 'Tape : ps aux puis ufw ______'],
      check: {
        type: 'seq',
        of: [
          { type: 'all', of: [BOSS_STEPS.persistance!, BOSS_STEPS.tuer!, BOSS_STEPS.bloquer!] },
          { type: 'all', of: [{ type: 'event', event: 'ps', where: { all: true } }, { type: 'event', event: 'ufwStatus' }] },
        ],
      },
      xp: 30,
    },
  ],
  solution: [
    'grep "Accepted" /var/log/auth.log',
    `reponse ${BOSS_IP}`,
    'reponse stagiaire',
    'su',
    'Astreinte-Fictive-2026',
    'crontab -u stagiaire -l',
    'crontab -u stagiaire -r',
    'ps aux',
    'kill 6666',
    'crontab -l',
    'ls -l /opt',
    'chmod 755 /opt/maintenance.sh',
    'passwd stagiaire',
    'Nouvelle-Phrase-Fictive-2026',
    'Nouvelle-Phrase-Fictive-2026',
    `ufw deny from ${BOSS_IP}`,
    'ps aux',
    'ufw status',
  ],
}
