import { describe, expect, it } from 'vitest'
import { COMMANDS, complete, run } from '../../src/engine'
import { exec, labo, play, text } from './helpers'

describe('pureté', () => {
  it('run ne modifie jamais le monde reçu', () => {
    const w = labo()
    const snapshot = JSON.stringify(w)
    run(w, 'cd /tmp')
    run(w, 'chmod 777 notes.txt')
    run(w, 'su')
    expect(JSON.stringify(w)).toBe(snapshot)
  })
})

describe('chaque commande a un mode d\'emploi complet', () => {
  it.each(COMMANDS.map((c) => [c.name, c] as const))('%s', (_n, c) => {
    expect(c.summary.length).toBeGreaterThan(5)
    expect(c.usage).toBeTruthy()
    expect(c.example).toBeTruthy()
  })
})

describe('whoami / pwd', () => {
  it('donne identité et dossier', () => {
    expect(text(exec(labo(), 'whoami').result)).toBe('coco')
    expect(text(exec(labo(), 'pwd').result)).toBe('/home/coco')
  })
})

describe('ls', () => {
  it('cache les fichiers qui commencent par un point', () => {
    const r = exec(labo(), 'ls').result
    expect(text(r)).toContain('notes.txt')
    expect(text(r)).not.toContain('.cache')
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'list', all: false }))
  })
  it('-a les montre et émet hiddenShown', () => {
    const r = exec(labo(), 'ls -a').result
    expect(text(r)).toContain('.cache')
    expect(r.events[0]).toMatchObject({ type: 'list', all: true, hiddenShown: ['/home/coco/.cache'] })
  })
  it('-l affiche les droits', () => {
    expect(text(exec(labo(), 'ls -l').result)).toMatch(/-rw-r----- coco\s+coco\s+\d+ notes\.txt/)
  })
  it('-la combiné', () => {
    const t = text(exec(labo(), 'ls -la').result)
    expect(t).toContain('drwx------ coco')
    expect(t).toContain('.cache/')
  })
  it('option inconnue expliquée', () => {
    const r = exec(labo(), 'ls -z').result
    expect(r.errorCode).toBe('EUSAGE')
    expect(r.tip?.next.join(' ')).toContain('-a')
  })
  it('permission refusée sur un dossier fermé', () => {
    const r = exec(labo(), 'ls /home/alice').result
    expect(r.errorCode).toBe('EACCES')
    expect(r.error).toContain('Permission non accordée')
    expect(r.tip?.cause).toContain('coco')
  })
  it('dossier inexistant : suggère la bonne casse', () => {
    const r = exec(labo(), 'ls /home/COCO').result
    expect(r.errorCode).toBe('ENOENT')
    expect(r.suggestion).toBe('ls /home/coco')
  })
})

describe('cd', () => {
  it('relatif, absolu, .., ~ et sans argument', () => {
    let w = exec(labo(), 'cd docs').world
    expect(w.cwd).toBe('/home/coco/docs')
    w = exec(w, 'cd ..').world
    expect(w.cwd).toBe('/home/coco')
    w = exec(w, 'cd /var/log').world
    expect(w.cwd).toBe('/var/log')
    w = exec(w, 'cd ~').world
    expect(w.cwd).toBe('/home/coco')
    w = exec(exec(w, 'cd /tmp').world, 'cd').world
    expect(w.cwd).toBe('/home/coco')
  })
  it('introuvable : cause + pwd/ls + adresse complète', () => {
    const r = exec(labo(), 'cd projets').result
    expect(r.errorCode).toBe('ENOENT')
    expect(r.error).toBe('cd: projets: Aucun fichier ou dossier de ce type')
    const steps = r.tip!.next.join('\n')
    expect(steps).toContain('pwd')
    expect(steps).toContain('ls')
    expect(steps).toContain('adresse complète')
    expect(steps).not.toContain('/home/coco/projets') // jamais d'exemple vers une adresse qui n'existe pas
  })
  it('faute de frappe dans un nom de dossier : propose le bon, avec son adresse complète', () => {
    const r = exec(labo(), 'cd doc').result
    expect(r.suggestion).toBe('cd docs')
    expect(r.tip!.next[0]).toBe('Tu voulais dire `cd docs` ?')
    expect(r.tip!.next.join(' ')).toContain('`cd /home/coco/docs`')
  })
  it('donne une piste si le fichier existe ailleurs', () => {
    const w = exec(labo(), 'cd /tmp').world
    const r = exec(w, 'cat notes.txt').result
    expect(r.tip!.next.join(' ')).toContain('/home/coco/notes.txt')
  })
  it('ne divulgue pas les fichiers cachés en piste', () => {
    const r = exec(labo(), 'cat x.txt').result
    expect(r.tip!.next.join(' ')).not.toContain('.cache')
  })
  it('vers un fichier : explique la différence', () => {
    const r = exec(labo(), 'cd notes.txt').result
    expect(r.errorCode).toBe('ENOTDIR')
    expect(r.tip?.next[0]).toContain('cat')
  })
  it('sans droit x : refuse', () => {
    const r = exec(labo(), 'cd /home/alice').result
    expect(r.errorCode).toBe('EACCES')
  })
  it('trop d\'arguments', () => {
    expect(exec(labo(), 'cd a b').result.errorCode).toBe('EUSAGE')
  })
})

describe('cat', () => {
  it('lit un fichier et émet read', () => {
    const r = exec(labo(), 'cat notes.txt').result
    expect(text(r)).toBe('ligne un\nligne deux\nLigne Trois')
    expect(r.events).toContainEqual({ type: 'read', path: '/home/coco/notes.txt' })
  })
  it('différence de casse : suggestion', () => {
    const r = exec(labo(), 'cat secret.txt').result
    expect(r.suggestion).toBe('cat Secret.txt')
    expect(r.tip!.next[0]).toContain('majuscules')
    expect(r.tip!.next[0]).toContain('cat Secret.txt')
  })
  it('dossier : explique', () => {
    expect(exec(labo(), 'cat docs').result.errorCode).toBe('EISDIR')
  })
  it('sans argument', () => {
    expect(exec(labo(), 'cat').result.errorCode).toBe('EUSAGE')
  })
  it('droits : groupe autorisé, autres refusés', () => {
    expect(exec(labo(), 'cat /srv/equipe.txt').result.errorCode).toBe('EACCES')
    const w = play(labo(), ['su alice', 'alice-pass-fictif']).world
    expect(text(exec(w, 'cat /srv/equipe.txt').result)).toBe('réservé équipe')
  })
})

describe('grep', () => {
  it('filtre un fichier', () => {
    expect(text(exec(labo(), 'grep deux notes.txt').result)).toBe('ligne deux')
  })
  it('-i -n -v -c', () => {
    expect(text(exec(labo(), 'grep -i trois notes.txt').result)).toBe('Ligne Trois')
    expect(text(exec(labo(), 'grep -n deux notes.txt').result)).toBe('2:ligne deux')
    expect(text(exec(labo(), 'grep -v ligne notes.txt').result)).toBe('Ligne Trois')
    expect(text(exec(labo(), 'grep -c Failed /var/log/acces.log').result)).toBe('3')
  })
  it('-o avec motif type IP', () => {
    expect(text(exec(labo(), 'grep -o "from [0-9.]*" /var/log/acces.log').result).split('\n')).toHaveLength(4)
  })
  it('-r cherche dans les sous-dossiers', () => {
    const r = exec(labo(), 'grep -r pomme /home/coco').result
    expect(text(r)).toContain('/home/coco/docs/a.txt:pomme')
    expect(r.events[0]).toMatchObject({ type: 'grep', recursive: true, matches: 2 })
  })
  it('dossier sans -r : propose -r', () => {
    const r = exec(labo(), 'grep pomme docs').result
    expect(r.errorCode).toBe('EISDIR')
    expect(r.tip?.next[0]).toContain('-r')
  })
  it('aucun résultat : pas une erreur, mais un conseil', () => {
    const r = exec(labo(), 'grep banane notes.txt').result
    expect(r.error).toBeUndefined()
    expect(r.tip?.next[0]).toContain('-i')
  })
  it('sans fichier ni tube : explique les 3 façons', () => {
    const r = exec(labo(), 'grep pomme').result
    expect(r.errorCode).toBe('ENOSTDIN')
    expect(r.tip!.next).toHaveLength(3)
  })
  it('motif invalide : recherche littérale', () => {
    expect(exec(labo(), 'grep "[" notes.txt').result.error).toBeUndefined()
  })
})

describe('find', () => {
  it('trouve par nom avec joker, y compris dans les dossiers cachés', () => {
    const r = exec(labo(), 'find /home/coco -name "*.txt"').result
    expect(text(r)).toContain('/home/coco/.cache/x.txt')
    expect(text(r)).toContain('/home/coco/docs/a.txt')
  })
  it('-type d', () => {
    const t = text(exec(labo(), 'find /home/coco -type d').result)
    expect(t).toContain('/home/coco/docs')
    expect(t).not.toContain('notes.txt')
  })
  it('signale les dossiers refusés', () => {
    expect(text(exec(labo(), 'find /home -name "*.txt"').result)).toContain("find: '/home/alice': Permission non accordée")
  })
  it('-name sans valeur', () => {
    expect(exec(labo(), 'find / -name').result.errorCode).toBe('EUSAGE')
  })
})

describe('chmod', () => {
  it('octal', () => {
    const w = exec(labo(), 'chmod 600 notes.txt').world
    expect(text(exec(w, 'ls -l notes.txt').result)).toMatch(/^-rw------- /)
  })
  it('symbolique', () => {
    const w = exec(labo(), 'chmod u+x,o+r notes.txt').world
    expect(text(exec(w, 'ls -l notes.txt').result)).toMatch(/^-rwxr--r-- /)
  })
  it('décode les chiffres en droits', () => {
    const d = exec(labo(), 'chmod 640 notes.txt').result.decode
    expect(d[1]?.explain).toContain('6 → le propriétaire : lire (4) + écrire (2)')
    expect(d[1]?.explain).toContain('0 → les autres : aucun droit')
  })
  it('pas propriétaire : refusé', () => {
    expect(exec(labo(), 'chmod 777 /srv/equipe.txt').result.errorCode).toBe('EPERM')
  })
  it('mode invalide', () => {
    expect(exec(labo(), 'chmod 999 notes.txt').result.errorCode).toBe('EUSAGE')
  })
  it('arguments manquants', () => {
    expect(exec(labo(), 'chmod 600').result.errorCode).toBe('EUSAGE')
  })
})

describe('su / exit', () => {
  it('demande un mot de passe masqué puis change d\'identité', () => {
    const first = exec(labo(), 'su alice')
    expect(first.result.prompt).toEqual({ label: 'Mot de passe :', secret: true })
    const second = exec(first.world, 'alice-pass-fictif')
    expect(second.world.user).toBe('alice')
    expect(second.world.cwd).toBe('/home/coco')
    expect(second.result.decode).toEqual([])
  })
  it('su - va dans le dossier personnel', () => {
    expect(play(labo(), ['su - alice', 'alice-pass-fictif']).world.cwd).toBe('/home/alice')
  })
  it('su seul = root', () => {
    expect(play(labo(), ['su', 'root-pass-fictif']).world.user).toBe('root')
  })
  it('mauvais mot de passe : explication', () => {
    const p = play(labo(), ['su alice', 'faux'])
    expect(p.world.user).toBe('coco')
    expect(p.results[1]?.errorCode).toBe('EAUTH')
    expect(p.results[1]?.tip?.cause).toContain('normal')
  })
  it('compte inconnu', () => {
    expect(exec(labo(), 'su bob').result.errorCode).toBe('ENOUSER')
  })
  it('exit revient en arrière, et explique quand il n\'y a rien à quitter', () => {
    const p = play(labo(), ['su alice', 'alice-pass-fictif', 'exit'])
    expect(p.world.user).toBe('coco')
    expect(exec(labo(), 'exit').result.tip?.cause).toContain('départ')
  })
  it('root n\'a pas besoin de mot de passe pour su', () => {
    expect(play(labo(), ['su', 'root-pass-fictif', 'su alice']).world.user).toBe('alice')
  })
})

describe('passwd', () => {
  it('change son propre mot de passe (double saisie)', () => {
    const p = play(labo(), ['passwd', 'Nouvelle-Phrase-1', 'Nouvelle-Phrase-1'])
    expect(p.world.accounts.coco?.password).toBe('Nouvelle-Phrase-1')
    expect(p.results[2]?.events).toContainEqual({ type: 'passwd', user: 'coco' })
  })
  it('refuse un mot de passe trop court', () => {
    expect(play(labo(), ['passwd', 'abc']).results[1]?.tip?.cause).toContain('force brute')
  })
  it('refuse deux saisies différentes', () => {
    expect(play(labo(), ['passwd', 'Phrase-Longue-1', 'Phrase-Longue-2']).results[2]?.errorCode).toBe('EMISMATCH')
  })
  it('seul root change celui des autres', () => {
    expect(exec(labo(), 'passwd alice').result.errorCode).toBe('EPERM')
    const p = play(labo(), ['su', 'root-pass-fictif', 'passwd alice', 'Phrase-Longue-9', 'Phrase-Longue-9'])
    expect(p.world.accounts.alice?.password).toBe('Phrase-Longue-9')
  })
})

describe('ps / kill', () => {
  it('ps = mes processus, ps aux = tous', () => {
    expect(text(exec(labo(), 'ps').result)).not.toContain('calcul')
    expect(text(exec(labo(), 'ps aux').result)).toContain('calcul')
    expect(text(exec(labo(), 'ps -ef').result)).toContain('calcul')
  })
  it('kill son propre processus', () => {
    const r = exec(labo(), 'kill 500')
    expect(r.world.processes.some((p) => p.pid === 500)).toBe(false)
  })
  it('kill le processus d\'un autre : refusé', () => {
    expect(exec(labo(), 'kill 600').result.errorCode).toBe('EPERM')
  })
  it('PID inexistant ou nom au lieu de PID', () => {
    expect(exec(labo(), 'kill 99999').result.errorCode).toBe('ESRCH')
    expect(exec(labo(), 'kill calcul').result.tip?.cause).toContain('PID')
  })
  it('persistance : le processus revient tant que la tâche cron existe', () => {
    const p = play(labo(), ['su', 'root-pass-fictif', 'kill 700'])
    const res = p.results[2]!
    expect(res.tip?.cause).toContain('PERSISTANCE')
    expect(p.world.processes.some((x) => x.command === '/tmp/mineur')).toBe(true)
    const p2 = play(p.world, ['crontab -u alice -r', `kill ${p.world.processes.find((x) => x.command === '/tmp/mineur')!.pid}`])
    expect(p2.world.processes.some((x) => x.command === '/tmp/mineur')).toBe(false)
  })
})

describe('crontab', () => {
  it('-l vide', () => {
    expect(text(exec(labo(), 'crontab -l').result)).toContain('pas de crontab pour coco')
  })
  it('-u réservé à root', () => {
    expect(exec(labo(), 'crontab -u alice -l').result.errorCode).toBe('EPERM')
    expect(text(play(labo(), ['su', 'root-pass-fictif', 'crontab -u alice -l']).results[2]!)).toContain('/tmp/mineur')
  })
  it('-e : explique pourquoi ce n\'est pas disponible', () => {
    expect(exec(labo(), 'crontab -e').result.errorCode).toBe('EUNSUPPORTED')
  })
  it('sans option', () => {
    expect(exec(labo(), 'crontab').result.errorCode).toBe('EUSAGE')
  })
})

describe('sort / uniq / wc / head / tail', () => {
  it('sort et sort -r', () => {
    expect(text(exec(labo(), 'sort docs/a.txt').result)).toBe('kiwi\npoire\npomme\npomme')
    expect(text(exec(labo(), 'sort -r docs/a.txt').result).split('\n')[0]).toBe('pomme')
  })
  it('sort -n trie numériquement (10 après 9)', () => {
    const r = exec(labo(), 'sort docs/a.txt | uniq -c | sort -rn').result
    expect(text(r).split('\n')[0]).toContain('2 pomme')
  })
  it('uniq sans sort : prévient', () => {
    const r = exec(labo(), 'uniq docs/a.txt').result
    expect(r.tip?.next[0]).toContain('sort')
  })
  it('sort | uniq -c compte', () => {
    const t = text(exec(labo(), 'sort docs/a.txt | uniq -c').result)
    expect(t).toContain('      2 pomme')
  })
  it('wc -l, et wc par défaut', () => {
    expect(text(exec(labo(), 'wc -l notes.txt').result)).toBe('3 notes.txt')
    expect(text(exec(labo(), 'cat notes.txt | wc').result)).toBe('3 6 32')
  })
  it('head / tail -n', () => {
    expect(text(exec(labo(), 'head -n 1 notes.txt').result)).toBe('ligne un')
    expect(text(exec(labo(), 'tail -n 1 notes.txt').result)).toBe('Ligne Trois')
    expect(text(exec(labo(), 'tail -1 notes.txt').result)).toBe('Ligne Trois')
  })
  it('sans entrée : explique le tube', () => {
    for (const c of ['sort', 'uniq', 'wc -l', 'head']) expect(exec(labo(), c).result.tip?.next[0]).toBeTruthy()
  })
})

describe('tubes', () => {
  it('chaîne 4 commandes (détection de force brute)', () => {
    const r = exec(labo(), 'grep Failed /var/log/acces.log | grep -o "from [0-9.]*" | sort | uniq -c').result
    expect(text(r)).toBe('      2 from 10.0.0.1\n      1 from 10.0.0.2')
    expect(r.events).toContainEqual({ type: 'pipe', commands: ['grep', 'grep', 'sort', 'uniq'] })
    expect(r.decode.filter((d) => d.token === '|')).toHaveLength(3)
  })
  it('tube vide : explique', () => {
    expect(exec(labo(), 'ls |').result.tip?.next[0]).toContain('commande1 | commande2')
  })
})

describe('ufw', () => {
  it('réservé à root', () => {
    const r = exec(labo(), 'ufw status').result
    expect(r.errorCode).toBe('EROOT')
    expect(r.tip?.next[0]).toContain('su')
  })
  it('deny, status, delete', () => {
    const p = play(labo(), ['su', 'root-pass-fictif', 'ufw deny from 203.0.113.66', 'ufw status'])
    expect(p.world.firewall).toEqual({ active: true, denied: ['203.0.113.66'] })
    expect(text(p.results[3]!)).toContain('DENY IN     203.0.113.66')
    const p2 = play(p.world, ['ufw delete deny from 203.0.113.66'])
    expect(p2.world.firewall.denied).toEqual([])
  })
  it('IP invalide', () => {
    expect(play(labo(), ['su', 'root-pass-fictif', 'ufw deny from 999.1.1.1']).results[2]?.errorCode).toBe('EUSAGE')
  })
})

describe('reponse / help / clear', () => {
  it('reponse émet un événement answer', () => {
    expect(exec(labo(), 'reponse  Bonjour  ').result.events).toContainEqual({ type: 'answer', text: 'Bonjour' })
    expect(exec(labo(), 'reponse').result.errorCode).toBe('EUSAGE')
  })
  it('reponse est signalée comme commande du jeu dans le décodage', () => {
    expect(exec(labo(), 'reponse x').result.decode[0]?.explain).toContain('JEU')
  })
  it('help liste seulement les commandes débloquées', () => {
    const t = text(exec(labo(), 'help', ['ls', 'cd']).result)
    expect(t).toContain('ls')
    expect(t).not.toContain('chmod')
    expect(text(exec(labo(), 'help grep').result)).toContain('Exemple')
  })
  it('clear', () => {
    expect(exec(labo(), 'clear').result.clear).toBe(true)
  })
})

describe('tolérance et commandes inconnues', () => {
  it('majuscules sur la commande acceptées, avec une note honnête', () => {
    const r = exec(labo(), 'PWD').result
    expect(text(r)).toBe('/home/coco')
    expect(r.decode[0]?.explain).toContain('minuscules')
  })
  it('guillemets de mobile acceptés', () => {
    expect(text(exec(labo(), 'grep “deux” notes.txt').result)).toBe('ligne deux')
  })
  it('« Tu voulais dire … ? »', () => {
    const r = exec(labo(), 'gerp deux notes.txt').result
    expect(r.suggestion).toBe('grep')
    expect(r.tip?.next[0]).toBe('Tu voulais dire `grep` ?')
  })
  it('login n\'est pas confondu : renvoie vers su', () => {
    const r = exec(labo(), 'login alice').result
    expect(r.tip?.cause).toContain('su')
    expect(r.suggestion).toBe('su')
  })
  it('anciennes commandes inventées : renvoient vers les vraies', () => {
    expect(exec(labo(), 'newpass').result.suggestion).toBe('passwd')
    expect(exec(labo(), 'bloque 1.2.3.4').result.suggestion).toBe('ufw')
  })
  it('commande totalement inconnue : help', () => {
    expect(exec(labo(), 'bonjour').result.tip?.next[0]).toContain('help')
  })
  it('commande verrouillée dans la leçon', () => {
    const r = exec(labo(), 'chmod 600 notes.txt', ['ls']).result
    expect(r.errorCode).toBe('ELOCKED')
  })
  it('redirection : non gérée mais expliquée', () => {
    const r = exec(labo(), 'cat notes.txt > copie.txt').result
    expect(r.errorCode).toBe('EUNSUPPORTED')
    expect(r.tip?.next.join(' ')).toContain('|')
  })
  it('guillemet non fermé', () => {
    expect(exec(labo(), 'grep "deux notes.txt').result.errorCode).toBe('EUSAGE')
  })
  it('ligne vide : rien', () => {
    expect(exec(labo(), '   ').result).toEqual({ output: [], decode: [], events: [] })
  })
})

describe('décodage pédagogique', () => {
  it('distingue adresse complète et chemin relatif', () => {
    const d = exec(labo(), 'ls /etc docs').result.decode
    expect(d[1]?.explain).toContain('adresse complète')
    expect(d[2]?.explain).toContain('chemin relatif')
    expect(d[2]?.explain).toContain('/home/coco/docs')
  })
  it('explique les options combinées', () => {
    const d = exec(labo(), 'ls -la').result.decode
    expect(d[1]?.explain).toContain('cachés')
    expect(d[1]?.explain).toContain('droits')
  })
})

describe('complétion Tab', () => {
  it('complète une commande', () => {
    expect(complete(labo(), 'gr')).toEqual({ line: 'grep ', options: [] })
    expect(complete(labo(), 'c').options).toEqual(expect.arrayContaining(['cd', 'cat', 'chmod']))
  })
  it('respecte les commandes débloquées', () => {
    expect(complete(labo(), 'ch', ['ls'])).toEqual({ line: 'ch', options: [] })
  })
  it('complète un chemin, dossier → /', () => {
    expect(complete(labo(), 'cd do').line).toBe('cd docs/')
    expect(complete(labo(), 'cat docs/a').line).toBe('cat docs/a.txt ')
    expect(complete(labo(), 'cat /var/lo').line).toBe('cat /var/log/')
  })
  it('ne propose les cachés que si on tape le point', () => {
    expect(complete(labo(), 'cd .c').line).toBe('cd .cache/')
    expect(complete(labo(), 'cat ').options).not.toContain('.cache/')
  })
})
