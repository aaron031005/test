import { createWorld } from '../../../engine'
import type { Scenario } from '../../types'

export const processus: Scenario = {
  id: 'processus',
  title: 'Le processus qui ne voulait pas mourir',
  brief:
    'Le serveur « web-02 » (fictif) chauffe : un processus mange tout le processeur. Repère-le, comprends pourquoi il revient, et débarrasse-t\'en proprement. Mot de passe root fourni par ton responsable pour cet exercice : Labo-Root-Fictif-9',
  allowed: ['help', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'grep', 'ps', 'kill', 'crontab', 'su', 'exit', 'reponse', 'clear'],
  world: () =>
    createWorld({
      hostname: 'web-02',
      user: 'coco',
      accounts: {
        coco: { password: 'coco-fictif-5' },
        root: { password: 'Labo-Root-Fictif-9' },
        'www-data': { password: '\u0000', home: '/var/www' },
      },
      fs: {
        '/var/www/': { owner: 'www-data', mode: 0o755 },
        '/tmp/.cache/': { owner: 'www-data', mode: 0o755 },
        '/tmp/.cache/kworkerd': {
          owner: 'www-data',
          mode: 0o755,
          content: '#!/bin/sh\n# (SIMULATION) faux « mineur de cryptomonnaie » déposé par un attaquant\n# il se fait passer pour un processus du noyau\n',
        },
        '/usr/local/bin/sauvegarde.sh': { owner: 'root', mode: 0o755, content: '#!/bin/sh\n# sauvegarde nocturne légitime (simulation)\n' },
      },
      processes: [
        { pid: 12, user: 'root', cpu: 0.0, command: '[kworker/0:1]' },
        { pid: 812, user: 'www-data', cpu: 0.4, command: '/usr/sbin/apache2 -k start' },
        { pid: 813, user: 'www-data', cpu: 0.3, command: '/usr/sbin/apache2 -k start' },
        { pid: 1337, user: 'coco', cpu: 0.0, command: '-bash' },
        { pid: 4242, user: 'www-data', cpu: 97.3, command: '/tmp/.cache/kworkerd', intruder: true, respawnBy: 'mal-1' },
      ],
      crontabs: {
        root: [{ id: 'ok-1', schedule: '0 3 * * *', command: '/usr/local/bin/sauvegarde.sh' }],
        'www-data': [{ id: 'mal-1', schedule: '* * * * *', command: '/tmp/.cache/kworkerd', malicious: true }],
      },
    }),
  objectives: [
    {
      id: 'spot',
      goal: 'Prends une photo de TOUS les processus de la machine.',
      why: 'Un processus = un programme en train de tourner. Le suspect n\'est pas forcément à toi : il faut tout voir.',
      hints: ['ps seul ne montre que tes processus.', 'Ajoute les options a (tous), u (détails), x (même sans terminal).', 'Tape : ps ___'],
      check: { type: 'event', event: 'ps', where: { all: true } },
      xp: 15,
    },
    {
      id: 'name',
      goal: 'Quel est le nom du programme suspect ?',
      why: 'Il imite « kworker », un vrai processus du noyau. Mais les vrais s\'affichent entre [crochets], appartiennent à root et ne vivent pas dans /tmp.',
      hints: ['Regarde la colonne %CPU : qui consomme presque tout ?', 'Compare avec [kworker/0:1], le vrai : propriétaire, emplacement, crochets.', 'Tape : reponse k_______'],
      check: { type: 'answer', accept: ['kworkerd', '/tmp/.cache/kworkerd'] },
      xp: 15,
    },
    {
      id: 'root',
      goal: 'Prends l\'identité root (mot de passe dans la mission).',
      why: 'Le processus appartient à www-data : seul son propriétaire ou root peut l\'arrêter ou lire ses tâches.',
      hints: ['Il faut changer d\'identité.', 'su sans nom = root.', 'Tape : s_ puis le mot de passe de la mission'],
      check: { type: 'user', is: 'root' },
      xp: 10,
    },
    {
      id: 'persistence',
      goal: 'Trouve ce qui relance le programme : regarde les tâches planifiées de www-data.',
      why: 'La persistance, c\'est le mécanisme qui fait revenir un intrus après un redémarrage ou un kill. Ici : cron, le planificateur de tâches.',
      hints: ['Le planificateur de tâches s\'appelle cron.', 'crontab -l liste ; -u choisit le compte (réservé à root).', 'Tape : crontab -u ________ -l'],
      check: { type: 'event', event: 'cronList', where: { user: 'www-data' } },
      xp: 20,
    },
    {
      id: 'cut',
      goal: 'Coupe la persistance : supprime les tâches planifiées de www-data.',
      why: '« * * * * * » = chaque minute. Tant que cette ligne existe, tuer le processus ne sert à rien.',
      hints: ['Il faut retirer la tâche planifiée.', 'crontab -r supprime les tâches ; -u vise le compte.', 'Tape : crontab -u www-data -_'],
      check: { type: 'cron', user: 'www-data', empty: true },
      xp: 20,
    },
    {
      id: 'kill',
      goal: 'Arrête le processus suspect.',
      why: 'Persistance coupée, on peut maintenant l\'arrêter pour de bon.',
      hints: ['Il te faut son numéro (PID).', 'ps aux donne le PID (2e colonne), kill l\'arrête.', 'Tape : kill ____'],
      check: { type: 'process', command: 'kworkerd', running: false },
      xp: 20,
    },
    {
      id: 'verify',
      goal: 'Vérifie que le suspect n\'est pas revenu.',
      why: 'Dernière étape de la méthode : on prouve que la correction marche, on ne le suppose pas.',
      hints: ['Reprends une photo des processus.', 'La même commande qu\'au début.', 'Tape : ps a__'],
      check: {
        type: 'seq',
        of: [
          { type: 'process', command: 'kworkerd', running: false },
          { type: 'event', event: 'ps', where: { all: true } },
        ],
      },
      xp: 10,
    },
  ],
  solution: ['ps aux', 'reponse kworkerd', 'su', 'Labo-Root-Fictif-9', 'crontab -u www-data -l', 'crontab -u www-data -r', 'kill 4242', 'ps aux'],
}
