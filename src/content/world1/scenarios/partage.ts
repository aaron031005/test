import { createWorld } from '../../../engine'
import type { Scenario } from '../../types'

export const partage: Scenario = {
  id: 'partage',
  title: 'Audit du dossier partagé',
  brief:
    'Le service RH signale que « n\'importe qui » pourrait modifier le fichier des salaires (fictif). Vérifie, découvre comment un simple compte pourrait devenir administrateur, puis répare. Tu es « coco », un compte ordinaire.',
  allowed: ['help', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'chmod', 'su', 'exit', 'reponse', 'clear'],
  world: () =>
    createWorld({
      hostname: 'srv-fichiers',
      user: 'coco',
      accounts: {
        coco: { password: 'coco-fictif-2' },
        admin: { password: 'Tournesol-Fictif-7', groups: ['admin', 'rh'] },
      },
      fs: {
        '/home/admin/': { owner: 'admin', mode: 0o755 },
        '/home/admin/.notes.txt': {
          owner: 'admin',
          mode: 0o644,
          content: 'Pense-bête perso\nmon mot de passe : Tournesol-Fictif-7\n(à ranger dans un gestionnaire de mots de passe un jour…)\n',
        },
        '/home/admin/rapport.txt': { owner: 'admin', mode: 0o640, content: 'Rapport trimestriel (fictif).\n' },
        '/srv/partage/': { owner: 'root', mode: 0o755 },
        '/srv/partage/lisezmoi.txt': { owner: 'root', mode: 0o644, content: 'Dossier partagé du service RH.\n' },
        '/srv/partage/salaires.csv': {
          owner: 'admin',
          group: 'rh',
          mode: 0o666,
          content: 'nom;salaire (données fictives)\nA. Martin;2100\nB. Durand;2350\nC. Petit;1980\n',
        },
      },
    }),
  objectives: [
    {
      id: 'inspect',
      goal: 'Affiche les droits détaillés des fichiers de /srv/partage.',
      why: 'Les droits disent QUI peut lire, écrire ou exécuter. C\'est la première chose qu\'on audite.',
      hints: ['ls a une option « long » qui affiche les droits.', 'ls -l suivi du dossier à inspecter.', 'Tape : ls -l /srv/_______'],
      check: { type: 'event', event: 'list', where: { path: '/srv/partage', long: true } },
      xp: 15,
    },
    {
      id: 'diagnose',
      goal: 'Quels sont les droits de salaires.csv, en chiffres ?',
      why: 'rw-rw-rw- = 666 : le propriétaire, le groupe ET tous les autres peuvent écrire. N\'importe quel compte peut modifier les salaires.',
      hints: ['Lis les 9 lettres après le premier caractère : 3 blocs (propriétaire, groupe, autres).', 'r = 4, w = 2, x = 1. Additionne chaque bloc.', 'rw- = 4+2+0. Tape : reponse ___'],
      check: { type: 'answer', accept: ['666', 'rw-rw-rw-'] },
      xp: 15,
    },
    {
      id: 'leak',
      goal: 'Le dossier personnel de « admin » est-il bien fermé ? Explore-le, fichiers cachés compris.',
      why: 'Un dossier en 755 laisse tout le monde entrer et lister. Un secret oublié dedans devient une porte d\'entrée.',
      hints: ['Regarde dans /home/admin, sans oublier les fichiers cachés.', 'ls -la montre tout avec les droits ; cat lit un fichier.', 'Tape : ls -la /home/admin puis cat /home/admin/.______.txt'],
      check: { type: 'event', event: 'read', where: { path: '/home/admin/.notes.txt' } },
      xp: 20,
    },
    {
      id: 'escalate',
      goal: 'Prouve le risque : deviens « admin » (simulation autorisée sur TON labo).',
      why: 'C\'est une élévation de privilèges : un secret mal protégé transforme un compte ordinaire en compte puissant. C\'est exactement ce que ferait un attaquant.',
      hints: ['Le mot de passe d\'admin est dans le fichier que tu viens de lire.', 'su change d\'identité ; le mot de passe ne s\'affiche pas quand tu le tapes.', 'Tape : su _____ puis le mot de passe'],
      check: { type: 'user', is: 'admin' },
      xp: 20,
    },
    {
      id: 'fix-salaires',
      goal: 'Répare salaires.csv : le propriétaire lit et écrit, le groupe RH lit seulement, les autres rien.',
      why: 'Principe du moindre privilège : chacun n\'a QUE les droits dont il a besoin.',
      hints: ['Traduis chaque public en chiffre : propriétaire rw-, groupe r--, autres ---.', 'chmod prend 3 chiffres puis le fichier.', 'Tape : chmod 6__ /srv/partage/salaires.csv'],
      check: { type: 'state', path: '/srv/partage/salaires.csv', mode: 0o640 },
      xp: 20,
    },
    {
      id: 'close-door',
      goal: 'Ferme la porte : le pense-bête et le dossier d\'admin ne doivent être accessibles qu\'à admin.',
      why: 'On supprime la cause de l\'élévation de privilèges, pas seulement le symptôme.',
      hints: ['Fichier : seul le propriétaire lit/écrit. Dossier : seul le propriétaire entre, lit et écrit.', 'Fichier → rw------- ; dossier → rwx------.', 'Tape : chmod 6__ /home/admin/.notes.txt puis chmod 7__ /home/admin'],
      check: {
        type: 'all',
        of: [
          { type: 'state', path: '/home/admin/.notes.txt', mode: 0o600 },
          { type: 'state', path: '/home/admin', mode: 0o700 },
        ],
      },
      xp: 25,
    },
    {
      id: 'leave',
      goal: 'Reviens à ton identité de départ.',
      why: 'On ne garde jamais un accès privilégié plus longtemps que nécessaire.',
      hints: ['Il faut quitter la session ouverte avec su.', 'La commande est le contraire d\'« entrer ».', 'Tape : e___'],
      check: { type: 'event', event: 'exit', where: { user: 'admin' } },
      xp: 10,
    },
  ],
  solution: [
    'ls -l /srv/partage',
    'reponse 666',
    'ls -la /home/admin',
    'cat /home/admin/.notes.txt',
    'su admin',
    'Tournesol-Fictif-7',
    'chmod 640 /srv/partage/salaires.csv',
    'chmod 600 /home/admin/.notes.txt',
    'chmod 700 /home/admin',
    'exit',
  ],
}
