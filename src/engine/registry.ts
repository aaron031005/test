import type { Command } from './commands/helpers'
import { fail, out } from './commands/helpers'
import { cat } from './commands/cat'
import { cd } from './commands/cd'
import { chmod } from './commands/chmod'
import { clear } from './commands/clear'
import { crontab } from './commands/crontab'
import { exit } from './commands/exit'
import { find } from './commands/find'
import { grep } from './commands/grep'
import { head, tail } from './commands/headtail'
import { kill } from './commands/kill'
import { ls } from './commands/ls'
import { passwd } from './commands/passwd'
import { ps } from './commands/ps'
import { pwd } from './commands/pwd'
import { reponse } from './commands/reponse'
import { sort } from './commands/sort'
import { su } from './commands/su'
import { ufw } from './commands/ufw'
import { uniq } from './commands/uniq'
import { wc } from './commands/wc'
import { whoami } from './commands/whoami'

const help: Command = {
  name: 'help',
  summary: 'liste les commandes disponibles, ou explique l\'une d\'elles (help ls)',
  usage: 'help [commande]',
  example: 'help grep',
  gameOnly: true,
  run({ args, allowed }) {
    const [target] = args
    const isVisible = (c: Command) => !allowed || allowed.includes(c.name) || c.name === 'help'
    const visible = COMMANDS.filter(isVisible)
    if (target) {
      const cmd = COMMANDS.find((c) => c.name === target.toLowerCase())
      if (!cmd || !isVisible(cmd))
        return fail('ENOCMD', `help: pas d'aide pour « ${target} »`, {
          cause: `« ${target} » n'est pas une commande disponible ici.`,
          next: ['Tape `help` seul pour voir la liste.'],
        })
      return out([
        { text: `${cmd.name} — ${cmd.summary}`, tone: 'accent' },
        { text: `Forme   : ${cmd.usage}` },
        { text: `Exemple : ${cmd.example}` },
        ...(cmd.gameOnly ? [{ text: '🎮 Commande du jeu : elle n\'existe pas sur un vrai système.', tone: 'warn' as const }] : []),
      ])
    }
    return out([
      { text: 'Commandes disponibles :', tone: 'accent' },
      ...visible.map((c) => ({ text: `  ${c.name.padEnd(8)} ${c.gameOnly ? '🎮 ' : ''}${c.summary}` })),
      { text: 'Astuce : `help nom` pour le détail d\'une commande.', tone: 'muted' },
    ])
  },
  decode: (args) => [
    { token: 'help', explain: '🎮 aide du jeu (sur un vrai Linux : `man commande` ou `commande --help`)' },
    ...args.slice(0, 1).map((a) => ({ token: a, explain: 'commande dont tu veux le détail' })),
  ],
}

export const COMMANDS: Command[] = [
  help,
  whoami,
  pwd,
  ls,
  cd,
  cat,
  grep,
  find,
  chmod,
  su,
  exit,
  passwd,
  ps,
  kill,
  crontab,
  sort,
  uniq,
  wc,
  head,
  tail,
  ufw,
  reponse,
  clear,
]

export const COMMAND_NAMES = COMMANDS.map((c) => c.name)

export function getCommand(name: string): Command | undefined {
  return COMMANDS.find((c) => c.name === name)
}

/**
 * Commandes réelles absentes du labo, ou faux amis : on explique au lieu de dire « introuvable ».
 */
export const OUTSIDE: Record<string, { cause: string; use?: string }> = {
  login: {
    cause: '`login` ouvre une session sur un écran de connexion (au démarrage d\'une machine). Dans un terminal déjà ouvert, pour changer d\'identité, on utilise `su`.',
    use: 'su',
  },
  newpass: { cause: '`newpass` n\'existe pas. La vraie commande pour changer un mot de passe est `passwd`.', use: 'passwd' },
  bloque: { cause: '`bloque` n\'existe pas. Pour bloquer une IP, on utilise le pare-feu : `ufw deny from IP`.', use: 'ufw' },
  bloquer: { cause: 'Pour bloquer une IP, on utilise le pare-feu : `ufw deny from IP`.', use: 'ufw' },
  sudo: { cause: '`sudo` (exécuter UNE commande en root) arrive au Monde 3. Ici, deviens root avec `su`, puis tape ta commande.', use: 'su' },
  rm: { cause: 'Supprimer des fichiers n\'est pas disponible dans ce labo : en réponse à incident, on garde les preuves.' },
  mv: { cause: 'Déplacer des fichiers n\'est pas disponible dans ce labo.' },
  cp: { cause: 'Copier des fichiers n\'est pas disponible dans ce labo.' },
  touch: { cause: 'Créer des fichiers n\'est pas disponible dans ce labo.' },
  mkdir: { cause: 'Créer des dossiers n\'est pas disponible dans ce labo.' },
  nano: { cause: 'Ce labo n\'a pas d\'éditeur de texte. Pour lire un fichier : `cat`.', use: 'cat' },
  vim: { cause: 'Ce labo n\'a pas d\'éditeur de texte. Pour lire un fichier : `cat`.', use: 'cat' },
  vi: { cause: 'Ce labo n\'a pas d\'éditeur de texte. Pour lire un fichier : `cat`.', use: 'cat' },
  less: { cause: '`less` affiche un fichier page par page. Ici, utilise `cat` (ou `head` / `tail`).', use: 'cat' },
  more: { cause: '`more` affiche un fichier page par page. Ici, utilise `cat`.', use: 'cat' },
  man: { cause: 'Le manuel (`man`) n\'est pas disponible ici. Tape `help commande`.', use: 'help' },
  echo: { cause: '`echo` affiche du texte. Pas utile dans ce labo.' },
  top: { cause: '`top` montre les processus en direct. Ici, prends une photo avec `ps aux`.', use: 'ps' },
  htop: { cause: '`htop` montre les processus en direct. Ici, prends une photo avec `ps aux`.', use: 'ps' },
  pkill: { cause: '`pkill` tue par NOM. Ici, on apprend à viser précisément : trouve le PID avec `ps aux`, puis `kill PID`.', use: 'kill' },
  killall: { cause: '`killall` tue par NOM. Ici : `ps aux` pour le PID, puis `kill PID`.', use: 'kill' },
  iptables: { cause: '`iptables` est le pare-feu « bas niveau ». Ce labo utilise `ufw`, plus simple : `ufw deny from IP`.', use: 'ufw' },
  ssh: { cause: 'Les connexions à distance arrivent au Monde 2 (Réseaux).' },
  ping: { cause: 'Le réseau arrive au Monde 2. Ici, tout se passe sur une seule machine simulée.' },
  nmap: { cause: 'Le scan de ports arrive au Monde 2, et seulement sur TON labo simulé.' },
  dir: { cause: '`dir` est la commande Windows. Sous Linux : `ls`.', use: 'ls' },
  cls: { cause: '`cls` est la commande Windows. Sous Linux : `clear`.', use: 'clear' },
  type: { cause: 'Sous Windows `type` affiche un fichier. Sous Linux : `cat`.', use: 'cat' },
  reponds: { cause: 'La commande du jeu s\'écrit `reponse` (sans accent).', use: 'reponse' },
  réponse: { cause: 'La commande du jeu s\'écrit `reponse` (sans accent).', use: 'reponse' },
}
