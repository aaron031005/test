# Cyber Quête

Apprendre la cybersécurité de A à Z, en français, comme avec un vrai prof : cours illustré, pas à pas guidé, défis avec indices, quiz qui explique chaque erreur, et un **terminal 100 % simulé**.

> **Charte** — Autorisation d'abord. Jamais contre un système qui ne t'appartient pas.
> Pratique réelle : tes machines, CTF, TryHackMe, HackTheBox.

## Lancer

```bash
npm install
npm run dev          # interface (accueil → carte → monde 1 → labos)
npm test             # tests Vitest du moteur et des scénarios
npm run lint
npm run build
npm run repl -- coffre   # jouer un scénario dans le terminal (:solution pour la solution, :q pour quitter)
```

Scénarios : `arbre`, `coffre`, `partage`, `recherche`, `journal`, `processus`, `incident`.

## Structure

```
src/engine/      moteur PUR (aucun DOM, réseau ou vrai shell) — garanti par ESLint
  vfs.ts           système de fichiers virtuel, droits Unix (propriétaire/groupe/autres)
  parser.ts        tolérance mobile (guillemets “ ”, tirets –, espaces), tubes |
  commands/        une commande par fichier : { run, decode, summary, usage, example }
  registry.ts      liste des commandes + faux amis expliqués (login → su, newpass → passwd…)
  run.ts           run(world, ligne) → { world, result } (immuable), saisies de mot de passe
  objectives.ts    objectifs déclaratifs + score de méthode du boss
  complete.ts      complétion Tab
src/content/     contenu pédagogique en TypeScript typé (chargé par monde, à la demande)
  worlds.ts        les 8 mondes et leur programme
  lexicon.ts       lexique (42 termes)
  world1/scenarios 7 scénarios avec objectifs, indices à 3 niveaux et solution testée
src/features/    écrans et panneaux : terminal, arbre, objectifs & indices, « Je suis perdu »,
                 aide-mémoire, lexique, accueil/charte, carte, labo
src/store/       progression (Zustand) derrière une interface ProgressRepo (localStorage → Supabase plus tard)
src/ui/          design system : Button, Sheet (<dialog> natif), Callout, Icon, Term, Md
tests/           216 tests : moteur, scénarios, arbre, « Je suis perdu », sauvegarde
```

Chaque commande renvoie `{ output, error?, tip?, decode[], events[] }` :
- `decode` : ce que fait chaque morceau de la commande tapée ;
- `tip` : en cas d'erreur, la cause probable **et** la marche à suivre ;
- `events` : ce qui s'est passé (fichier lu, processus tué…), utilisé par les objectifs.

## Simplifications signalées

Ce qui est simplifié par rapport à un vrai Linux est dit dans le décodage : `ls -l` sans date ni nombre de liens, `passwd` qui ne redemande pas l'ancien mot de passe, `ufw` limité aux règles par IP source, motifs `grep` en expressions régulières JavaScript, `crontab -e` indisponible (pas d'éditeur), le respawn cron est immédiat (« 1 minute plus tard »).

Toutes les données sont fictives. Les IP viennent des plages réservées à la documentation (RFC 5737 : 192.0.2.x, 198.51.100.x, 203.0.113.x).

## Jalons

- [x] **M1** — moteur de terminal simulé + tests
- [x] M2 — interface d'apprentissage
- [ ] M3 — format des leçons et contenu du Monde 1
- [ ] M4 — gamification et boss
- [ ] M5 — PWA, Playwright, guide, config Netlify (sans déploiement)
