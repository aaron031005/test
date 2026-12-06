/**
 * Lexique : chaque terme technique, expliqué simplement.
 * « simplified » signale une définition volontairement simplifiée.
 */
export interface Term {
  id: string
  term: string
  short: string
  long?: string
  example?: string
  simplified?: boolean
  see?: string[]
}

export const LEXICON: Term[] = [
  { id: 'hacker-ethique', term: 'Hacker éthique', short: 'Personne qui cherche des failles AVEC autorisation, pour les faire corriger.', long: 'Même technique qu\'un attaquant, mais avec un accord écrit du propriétaire, un périmètre défini et un rapport à la fin. Sans autorisation, c\'est illégal, quelles que soient les intentions.', see: ['autorisation', 'ctf'] },
  { id: 'autorisation', term: 'Autorisation', short: 'Accord explicite (idéalement écrit) du propriétaire d\'un système pour le tester.', long: 'La règle d\'or : jamais contre un système qui ne t\'appartient pas. Tes machines, les CTF, TryHackMe et HackTheBox sont faits pour pratiquer légalement.' },
  { id: 'terminal', term: 'Terminal', short: 'Fenêtre où l\'on tape des commandes au lieu de cliquer.', long: 'Plus rapide et plus précis que la souris, et souvent le seul accès possible à un serveur distant.', see: ['shell', 'commande'] },
  { id: 'shell', term: 'Shell', short: 'Programme qui lit tes commandes et les exécute (ex. bash).', long: 'Le terminal est la fenêtre, le shell est l\'interprète à l\'intérieur.' },
  { id: 'commande', term: 'Commande', short: 'Premier mot d\'une ligne : le programme à lancer (ls, cd, cat…).', example: 'Dans « ls -l /home », la commande est ls.', see: ['option', 'argument'] },
  { id: 'option', term: 'Option', short: 'Réglage d\'une commande, qui commence par un tiret (-l, -a).', example: 'ls -la = ls -l -a : les options courtes se collent.' },
  { id: 'argument', term: 'Argument', short: 'Ce sur quoi la commande agit : un fichier, un dossier, un texte.', example: 'Dans « cat notes.txt », notes.txt est l\'argument.' },
  { id: 'linux', term: 'Linux', short: 'Système d\'exploitation libre qui fait tourner la majorité des serveurs du monde.', long: 'Ubuntu, Debian ou Kali sont des « distributions » de Linux.' },
  { id: 'arborescence', term: 'Arborescence', short: 'Organisation des fichiers en dossiers imbriqués, comme les branches d\'un arbre.', see: ['racine', 'chemin-absolu'] },
  { id: 'racine', term: 'Racine ( / )', short: 'Le tout premier dossier, qui contient tous les autres.', long: 'Sous Linux, il n\'y a pas de C: ou D: : tout part de /.' },
  { id: 'dossier-personnel', term: 'Dossier personnel ( ~ )', short: 'Ton dossier à toi, souvent /home/ton-nom. Le symbole ~ le désigne.', example: 'cd ~ ou cd tout seul te ramène chez toi.' },
  { id: 'chemin-absolu', term: 'Adresse complète (chemin absolu)', short: 'Chemin qui commence par / : il part de la racine et marche d\'où que tu sois.', example: '/home/coco/notes.txt', see: ['chemin-relatif'] },
  { id: 'chemin-relatif', term: 'Chemin relatif', short: 'Chemin qui part du dossier où tu es (pas de / au début).', example: 'Depuis /home/coco, « notes/todo.txt » désigne /home/coco/notes/todo.txt.', see: ['chemin-absolu', 'point-point'] },
  { id: 'point-point', term: '.. (point point)', short: 'Le dossier parent, un cran au-dessus. Un seul point = le dossier où tu es.' },
  { id: 'fichier-cache', term: 'Fichier caché', short: 'Fichier dont le nom commence par un point. Masqué par défaut, mais PAS protégé.', example: 'ls -a les montre. .bashrc, .ssh sont des classiques.' },
  { id: 'droits', term: 'Droits (permissions)', short: 'Qui peut lire (r), écrire (w) ou exécuter (x) un fichier.', long: 'Trois publics : le propriétaire, le groupe, les autres. Affichés par ls -l, modifiés par chmod.', see: ['octal', 'proprietaire', 'groupe'] },
  { id: 'octal', term: 'Droits en chiffres (octal)', short: 'Chaque public reçoit un chiffre = 4 (lire) + 2 (écrire) + 1 (exécuter).', example: '640 = propriétaire rw-, groupe r--, autres ---.' },
  { id: 'proprietaire', term: 'Propriétaire', short: 'Le compte à qui appartient un fichier. Lui seul (ou root) peut changer ses droits.' },
  { id: 'groupe', term: 'Groupe', short: 'Ensemble de comptes qui partagent des droits sur des fichiers.', example: 'Le groupe « rh » peut lire salaires.csv.' },
  { id: 'root', term: 'root', short: 'Le compte administrateur : il a tous les droits sur la machine.', long: 'On ne l\'utilise que le temps nécessaire. Un attaquant qui devient root contrôle tout.' },
  { id: 'elevation', term: 'Élévation de privilèges', short: 'Passer d\'un compte limité à un compte plus puissant (souvent root).', long: 'Causes typiques : mot de passe qui traîne, fichier lancé par root mais modifiable par tous, logiciel pas à jour.' },
  { id: 'moindre-privilege', term: 'Moindre privilège', short: 'Donner à chacun uniquement les droits dont il a besoin, rien de plus.' },
  { id: 'mot-de-passe', term: 'Mot de passe', short: 'Secret qui prouve ton identité. Long, unique, rangé dans un gestionnaire.', long: 'Une phrase de 4 mots est plus solide qu\'un mot court plein de symboles.' },
  { id: 'cle-api', term: 'Clé d\'API', short: 'Secret qui permet à un programme d\'utiliser un service en ligne.', long: 'Si elle fuite : on la révoque et on en crée une nouvelle. La supprimer du fichier ne suffit pas.' },
  { id: 'sauvegarde', term: 'Sauvegarde (.bak)', short: 'Copie d\'un fichier. Oubliée sur un serveur web, elle peut exposer des secrets.' },
  { id: 'recursif', term: 'Récursif', short: 'Qui s\'applique à un dossier ET à tous ses sous-dossiers.', example: 'grep -r cherche partout en dessous.' },
  { id: 'motif', term: 'Motif', short: 'Le texte (ou la forme de texte) que grep cherche.', example: '« from [0-9.]* » = « from » suivi de chiffres et de points.', simplified: true },
  { id: 'tube', term: 'Tube ( | )', short: 'Envoie le résultat d\'une commande comme entrée de la suivante.', example: 'grep Failed auth.log | wc -l : filtre puis compte.' },
  { id: 'journal', term: 'Journal (log)', short: 'Fichier où le système note ce qui se passe, ligne par ligne, avec l\'heure.', example: '/var/log/auth.log note les connexions.' },
  { id: 'force-brute', term: 'Force brute', short: 'Essayer des milliers de mots de passe à la chaîne jusqu\'à tomber sur le bon.', long: 'Signe typique : des dizaines de « Failed password » depuis la même IP en quelques minutes.' },
  { id: 'ip', term: 'Adresse IP', short: 'Numéro qui identifie une machine sur un réseau, ex. 203.0.113.66.', long: 'Les adresses 192.0.2.x, 198.51.100.x et 203.0.113.x sont réservées aux exemples : elles n\'appartiennent à personne.' },
  { id: 'pare-feu', term: 'Pare-feu', short: 'Filtre qui autorise ou bloque des connexions réseau.', example: 'ufw deny from 203.0.113.66' },
  { id: 'processus', term: 'Processus', short: 'Un programme en train de tourner. Chacun a un numéro unique : le PID.' },
  { id: 'pid', term: 'PID', short: 'Process ID : le numéro unique d\'un processus, utilisé par kill.' },
  { id: 'cpu', term: '%CPU', short: 'Part du processeur utilisée par un processus. Près de 100 % en continu = suspect.' },
  { id: 'cron', term: 'cron', short: 'Le planificateur de tâches : il lance des commandes à heure fixe.', example: '« * * * * * » = chaque minute ; « 0 3 * * * » = chaque jour à 3 h.' },
  { id: 'persistance', term: 'Persistance', short: 'Mécanisme qui permet à un intrus de revenir même après un kill ou un redémarrage.', long: 'Exemples : tâche cron, service ajouté, clé SSH déposée. On la coupe AVANT de tuer.' },
  { id: 'incident', term: 'Réponse à incident', short: 'Méthode pour gérer une attaque : comprendre, contenir, éradiquer, réparer, vérifier.', simplified: true },
  { id: 'signal', term: 'Signal', short: 'Message envoyé à un processus. 15 = « arrête-toi proprement », 9 = « arrête-toi tout de suite ».' },
  { id: 'malware', term: 'Logiciel malveillant', short: 'Programme conçu pour nuire : voler, espionner, chiffrer, miner de la cryptomonnaie…' },
  { id: 'ssh', term: 'SSH', short: 'Protocole pour se connecter à distance au terminal d\'une machine, de façon chiffrée.' },
  { id: 'ctf', term: 'CTF', short: '« Capture The Flag » : compétition légale où l\'on résout des défis de sécurité.' },
]

export function findTerm(id: string): Term | undefined {
  return LEXICON.find((t) => t.id === id)
}
