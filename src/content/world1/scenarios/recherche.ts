import { createWorld } from '../../../engine'
import type { Scenario } from '../../types'

export const recherche: Scenario = {
  id: 'recherche',
  title: 'Les sauvegardes oubliées',
  brief:
    'Le serveur web « web-01 » (fictif) a été mis à jour. Un développeur avoue avoir peut-être laissé traîner une vieille sauvegarde avec des secrets. Trouve-la avant un attaquant.',
  allowed: ['help', 'whoami', 'pwd', 'ls', 'cd', 'cat', 'grep', 'find', 'reponse', 'clear'],
  world: () =>
    createWorld({
      hostname: 'web-01',
      user: 'coco',
      accounts: { coco: { password: 'coco-fictif-3' }, 'www-data': { password: '\u0000', home: '/var/www' } },
      fs: {
        '/var/www/': { owner: 'www-data', mode: 0o755 },
        '/var/www/site/': { owner: 'www-data', mode: 0o755 },
        '/var/www/site/index.html': { owner: 'www-data', content: '<h1>Boutique (fictive)</h1>\n' },
        '/var/www/site/contact.php': { owner: 'www-data', content: '<?php\n// formulaire de contact\necho "Merci !";\n' },
        '/var/www/site/config.php': {
          owner: 'www-data',
          content: "<?php\n// bonne pratique : le secret vient de l'environnement, pas du code\n$api_key = getenv('API_KEY');\n",
        },
        '/var/www/site/notes-dev.txt': { owner: 'www-data', content: 'TODO : supprimer les vieux backups du dossier old/\n' },
        '/var/www/site/assets/style.css': { owner: 'www-data', content: 'body { background: #000; }\n' },
        '/var/www/site/old/': { owner: 'www-data', mode: 0o755 },
        '/var/www/site/old/config.php.bak': {
          owner: 'www-data',
          content: '<?php\n// ancienne config — À SUPPRIMER\n$api_key = "DEMO-KEY-1234-FICTIVE";\n$db_pass = "motdepasse-fictif";\n',
        },
        '/var/www/site/old/logo.png.bak': { owner: 'www-data', content: '(image binaire simulée)\n' },
      },
    }),
  objectives: [
    {
      id: 'find-bak',
      goal: 'Trouve tous les fichiers de sauvegarde (.bak) sous /var/www.',
      why: 'Les sauvegardes oubliées sont un classique : le serveur ne les exécute pas, il les SERT tels quels… secrets compris.',
      hints: ['Les sauvegardes finissent souvent par .bak.', 'find cherche par NOM dans tous les sous-dossiers ; * remplace n\'importe quel début.', 'Tape : find /var/www -name "*.___"'],
      check: { type: 'event', event: 'find', where: { results: '/var/www/site/old/config.php.bak' } },
      xp: 20,
    },
    {
      id: 'grep-secret',
      goal: 'Cherche dans TOUT le site les lignes qui parlent de « api_key ».',
      why: 'grep -r fouille le contenu de tous les fichiers d\'un coup : c\'est comme ça qu\'on repère une fuite de secret.',
      hints: ['Tu cherches un mot DANS les fichiers, pas un nom de fichier.', 'grep cherche dans le contenu ; -r le rend récursif (tous les sous-dossiers).', 'Tape : grep -r api_key /___/___'],
      check: { type: 'event', event: 'grep', where: { recursive: true, matches: '>0' } },
      xp: 20,
    },
    {
      id: 'answer-key',
      goal: 'Quelle clé d\'API a fuité ?',
      why: 'Une clé exposée doit être révoquée et remplacée immédiatement : la supprimer du fichier ne suffit pas, elle a pu être copiée.',
      hints: ['Compare les deux config : laquelle contient la clé en clair ?', 'La ligne est dans config.php.bak.', 'Tape : reponse DEMO-KEY-____-FICTIVE'],
      check: { type: 'answer', accept: ['DEMO-KEY-1234-FICTIVE'] },
      xp: 20,
    },
  ],
  solution: ['find /var/www -name "*.bak"', 'grep -r api_key /var/www', 'reponse DEMO-KEY-1234-FICTIVE'],
}
