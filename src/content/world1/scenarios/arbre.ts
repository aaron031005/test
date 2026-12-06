import { createWorld } from '../../../engine'
import type { Scenario } from '../../types'

export const arbre: Scenario = {
  id: 'arbre',
  title: 'Premiers pas dans l\'arbre',
  brief:
    'Tu viens d\'arriver sur la machine « labo-coco ». Avant toute chose, un professionnel se repère : où suis-je, sous quelle identité, qu\'y a-t-il autour ?',
  allowed: ['help', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'reponse', 'clear'],
  world: () =>
    createWorld({
      hostname: 'labo-coco',
      user: 'coco',
      accounts: { coco: { password: 'coco-fictif-0' } },
      fs: {
        '/home/coco/bienvenue.txt': { owner: 'coco', mode: 0o640, content: 'Bienvenue sur ton labo. Ici tout est simulé : tu ne peux rien casser.\n' },
        '/home/coco/projets/': { owner: 'coco', mode: 0o750 },
        '/home/coco/projets/site/': { owner: 'coco', mode: 0o750 },
        '/home/coco/projets/site/index.html': { owner: 'coco', mode: 0o644, content: '<h1>Mon site (fictif)</h1>\n' },
        '/home/coco/projets/site/lisez-moi.txt': { owner: 'coco', mode: 0o644, content: 'Le mot de passage de ce niveau est : RACINE\n' },
        '/home/coco/photos/': { owner: 'coco', mode: 0o750 },
      },
    }),
  objectives: [
    {
      id: 'where',
      goal: 'Découvre dans quel dossier tu te trouves.',
      why: 'Un chemin relatif dépend de l\'endroit où tu es. Sans le savoir, tu te perds.',
      hints: ['Le terminal peut te donner ton adresse actuelle.', 'La commande s\'appelle « print working directory ».', 'Tape : p__'],
      check: { type: 'ran', cmd: 'pwd' },
      xp: 10,
    },
    {
      id: 'look',
      goal: 'Regarde ce qu\'il y a autour de toi.',
      why: 'On ne peut pas ouvrir ce qu\'on ne voit pas. Lister, c\'est allumer la lumière.',
      hints: ['Il existe une commande qui liste le contenu d\'un dossier.', 'Son nom est l\'abréviation de « list ».', 'Tape : l_'],
      check: { type: 'event', event: 'list' },
      xp: 10,
    },
    {
      id: 'go',
      goal: 'Rends-toi dans le dossier du site, rangé dans « projets ».',
      why: 'Se déplacer évite de taper de longues adresses à chaque commande.',
      hints: ['Le site est dans projets, lui-même dans ton dossier.', 'cd (change directory) te déplace. On peut enchaîner les dossiers avec /.', 'Tape : cd projets/____'],
      check: { type: 'event', event: 'cd', where: { path: '/home/coco/projets/site' } },
      xp: 15,
    },
    {
      id: 'read',
      goal: 'Lis le fichier « lisez-moi » du site et donne le mot de passage.',
      why: 'Lire un fichier sans l\'ouvrir dans un logiciel : c\'est le geste de base de toute enquête.',
      hints: ['Le mot est écrit dans lisez-moi.txt.', 'cat affiche le contenu d\'un fichier ; reponse envoie ta réponse.', 'Tape : cat lisez-moi.txt puis reponse ______'],
      check: { type: 'answer', accept: ['RACINE'] },
      xp: 15,
    },
    {
      id: 'abs',
      goal: 'Sans bouger, lis le fichier /etc/hostname grâce à son adresse complète.',
      why: 'Une adresse complète (qui commence par /) marche d\'où que tu sois. C\'est la solution quand tu es perdu.',
      hints: ['Pas besoin de te déplacer si tu donnes l\'adresse entière.', 'cat accepte une adresse complète.', 'Tape : cat /___/hostname'],
      check: { type: 'event', event: 'read', where: { path: '/etc/hostname' } },
      xp: 15,
    },
  ],
  solution: ['pwd', 'ls', 'cd projets/site', 'cat lisez-moi.txt', 'reponse RACINE', 'cat /etc/hostname'],
}
