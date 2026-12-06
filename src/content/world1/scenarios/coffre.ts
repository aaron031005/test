import { createWorld } from '../../../engine'
import type { Scenario } from '../../types'

export const coffre: Scenario = {
  id: 'coffre',
  title: 'Le coffre caché',
  brief: 'Un ancien stagiaire a caché le code du coffre (fictif) quelque part dans ton dossier personnel. Retrouve-le sans rien casser.',
  allowed: ['help', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'reponse', 'clear'],
  world: () =>
    createWorld({
      hostname: 'labo-coco',
      user: 'coco',
      accounts: { coco: { password: 'coco-fictif-1' } },
      fs: {
        '/home/coco/mission.txt': {
          owner: 'coco',
          mode: 0o640,
          content:
            'MISSION — Le coffre\nLe code est dans ton dossier, mais il ne se montre pas tout seul.\nIndice : sous Linux, ce qui commence par un point est caché.\n',
        },
        '/home/coco/.bashrc': { owner: 'coco', mode: 0o644, content: '# réglages du terminal (fichier caché classique)\nalias ll="ls -l"\n' },
        '/home/coco/notes/': { owner: 'coco', mode: 0o750 },
        '/home/coco/notes/courses.txt': { owner: 'coco', mode: 0o640, content: 'pain\nlait\ncafé\n' },
        '/home/coco/notes/todo.txt': { owner: 'coco', mode: 0o640, content: '- ranger le dossier caché .coffre\n- changer le code un jour\n' },
        '/home/coco/.coffre/': { owner: 'coco', mode: 0o700 },
        '/home/coco/.coffre/code.txt': { owner: 'coco', mode: 0o600, content: 'Code du coffre (fictif) : ORCHIDEE-42\n' },
      },
    }),
  objectives: [
    {
      id: 'mission',
      goal: 'Lis la mission.',
      why: 'Étape 1 de la méthode : comprendre la demande AVANT d\'agir.',
      hints: ['La mission est un fichier texte dans ton dossier.', 'cat affiche un fichier.', 'Tape : cat _______.txt'],
      check: { type: 'event', event: 'read', where: { path: '/home/coco/mission.txt' } },
      xp: 10,
    },
    {
      id: 'hidden',
      goal: 'Fais apparaître les fichiers cachés de ton dossier.',
      why: 'Un fichier caché n\'est PAS protégé : il est juste masqué par défaut. Un attaquant (ou un défenseur) regarde toujours là.',
      hints: ['ls seul ne montre pas tout.', 'ls a une option « all » qui montre aussi les noms qui commencent par un point.', 'Tape : ls -_'],
      check: { type: 'event', event: 'list', where: { path: '/home/coco', all: true } },
      xp: 15,
    },
    {
      id: 'open',
      goal: 'Ouvre le contenu du coffre.',
      why: 'Le dossier caché contient le secret. Remarque ses droits : seul toi peux y entrer.',
      hints: ['Le coffre est un DOSSIER caché.', 'Entre dedans avec cd, puis liste et lis.', 'Tape : cd .______ puis ls puis cat ____.txt'],
      check: { type: 'event', event: 'read', where: { path: '/home/coco/.coffre/code.txt' } },
      xp: 20,
    },
    {
      id: 'answer',
      goal: 'Donne le code du coffre.',
      why: 'Prouver ce qu\'on a trouvé : en audit, chaque découverte doit être notée précisément.',
      hints: ['Le code est écrit dans code.txt.', 'La commande du jeu reponse envoie ta réponse.', 'Tape : reponse ________-__'],
      check: { type: 'answer', accept: ['ORCHIDEE-42', 'orchidée-42'] },
      xp: 15,
    },
  ],
  solution: ['cat mission.txt', 'ls -a', 'cd .coffre', 'cat code.txt', 'reponse ORCHIDEE-42'],
}
