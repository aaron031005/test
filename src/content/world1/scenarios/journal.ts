import { createWorld } from '../../../engine'
import type { Scenario } from '../../types'
import { authLog, interleave, times } from './logs'

export const ATTACKER_IP = '203.0.113.66'

export const journalLog = authLog(
  [
    { kind: 'accept', user: 'coco', ip: '192.0.2.10' },
    { kind: 'cron' },
    ...interleave(
      times(38, { kind: 'fail-root', ip: ATTACKER_IP }),
      [...times(4, { kind: 'fail-invalid', user: 'admin', ip: '198.51.100.23' }), { kind: 'cron' }, { kind: 'accept', user: 'coco', ip: '192.0.2.10' }],
    ),
    { kind: 'accept', user: 'coco', ip: '192.0.2.10' },
  ],
  'srv-web',
)

export const journal: Scenario = {
  id: 'journal',
  title: 'Quelqu\'un frappe à la porte',
  brief:
    'Cette nuit, le serveur « srv-web » (fictif) a ralenti. Tu es « analyste » : tu as le droit de lire les journaux. Lis-les, compte, identifie l\'origine… et vérifie si quelqu\'un est entré.',
  allowed: ['help', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'grep', 'find', 'sort', 'uniq', 'wc', 'head', 'tail', 'reponse', 'clear'],
  world: () =>
    createWorld({
      hostname: 'srv-web',
      user: 'analyste',
      accounts: { analyste: { password: 'analyste-fictif-4', groups: ['analyste', 'adm'] }, coco: { password: 'coco-fictif-4' } },
      fs: {
        '/var/log/auth.log': { owner: 'root', group: 'adm', mode: 0o640, content: journalLog },
        '/var/log/syslog': { owner: 'root', group: 'adm', mode: 0o640, content: 'Dec  6 02:58:00 srv-web systemd[1]: Started Daily apt download activities.\n' },
      },
    }),
  objectives: [
    {
      id: 'peek',
      goal: 'Jette un œil à la fin du journal des connexions : /var/log/auth.log.',
      why: 'Le journal d\'authentification note chaque tentative de connexion : c\'est la caméra de surveillance de la porte d\'entrée.',
      hints: ['Le fichier est long : regarde seulement les dernières lignes.', 'tail affiche la fin d\'un fichier (cat marche aussi).', 'Tape : tail /var/log/____.log'],
      check: { type: 'event', event: 'read', where: { path: '/var/log/auth.log' } },
      xp: 10,
    },
    {
      id: 'count',
      goal: 'Combien y a-t-il de tentatives ratées (« Failed password ») ?',
      why: 'Des dizaines d\'échecs en quelques minutes = force brute : un programme essaie des mots de passe à la chaîne.',
      hints: [
        'Filtre d\'abord les lignes ratées, puis compte-les.',
        'grep filtre, wc -l compte les lignes, et le tube | envoie le résultat de l\'un dans l\'autre.',
        'Tape : grep "Failed" /var/log/auth.log | __ -l puis reponse __',
      ],
      check: { type: 'answer', accept: ['42'] },
      xp: 20,
    },
    {
      id: 'origin',
      goal: 'Quelle adresse IP a fait le plus de tentatives ?',
      why: 'Identifier la source permet de la bloquer, et de prévenir l\'hébergeur de l\'attaquant.',
      hints: [
        'Isole juste le morceau « from IP » des lignes ratées, puis compte chaque IP.',
        'grep -o garde seulement le morceau trouvé ; sort trie ; uniq -c compte les doublons qui se suivent.',
        'Tape : grep "Failed" /var/log/auth.log | grep -o "from [0-9.]*" | ____ | uniq -c',
      ],
      check: { type: 'answer', accept: [ATTACKER_IP] },
      xp: 25,
    },
    {
      id: 'breach',
      goal: 'Cette IP a-t-elle réussi à se connecter ? Réponds oui ou non.',
      why: 'Beaucoup d\'échecs ne veut pas dire intrusion. Les connexions réussies sont notées « Accepted ». Un bon analyste vérifie avant de conclure.',
      hints: ['Cherche les connexions réussies et regarde d\'où elles viennent.', 'Les réussites contiennent le mot « Accepted ».', 'Tape : grep "________" /var/log/auth.log puis reponse oui/non'],
      check: { type: 'answer', accept: ['non', 'no'] },
      xp: 20,
    },
  ],
  solution: [
    'tail /var/log/auth.log',
    'grep "Failed" /var/log/auth.log | wc -l',
    'reponse 42',
    'grep "Failed" /var/log/auth.log | grep -o "from [0-9.]*" | sort | uniq -c',
    `reponse ${ATTACKER_IP}`,
    'grep "Accepted" /var/log/auth.log',
    'reponse non',
  ],
}
