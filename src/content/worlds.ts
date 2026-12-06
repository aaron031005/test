import type { WorldMeta } from './types'

/** Métadonnées légères des 8 mondes (dans le bundle initial). Le contenu est chargé à la demande. */
export const WORLDS: WorldMeta[] = [
  {
    id: 1,
    title: 'Bases',
    tagline: 'Le terminal, les fichiers, les droits, les journaux : la boîte à outils de tout défenseur.',
    program: ['Hacker éthique et méthode', 'Terminal et arborescence', 'Fichiers cachés et secrets', 'Droits et élévation de privilèges', 'grep, find et tubes', 'Processus et persistance', 'BOSS : réponse à incident'],
    available: true,
  },
  {
    id: 2,
    title: 'Réseaux',
    tagline: 'Comment les machines se parlent, et comment écouter sans espionner.',
    program: ['Adresses IP et masques', 'Ports et services', 'DNS : l\'annuaire d\'Internet', 'Scanner SON labo (et seulement lui)'],
    available: false,
  },
  {
    id: 3,
    title: 'Linux avancé',
    tagline: 'Services, utilisateurs, sudo : administrer sans ouvrir de brèche.',
    program: ['Services et démarrage', 'Utilisateurs et groupes', 'sudo et ses pièges', 'Durcir un serveur'],
    available: false,
  },
  {
    id: 4,
    title: 'Web',
    tagline: 'Ce qui se passe vraiment quand tu cliques.',
    program: ['HTTP : requêtes et réponses', 'Cookies', 'Sessions et authentification', 'Les outils du navigateur'],
    available: false,
  },
  {
    id: 5,
    title: 'Attaques web',
    tagline: 'Trouver, exploiter en simulation, comprendre, réparer, vérifier.',
    program: ['Injection SQL', 'XSS (script injecté)', 'Contrôle d\'accès cassé', 'RLS Supabase oubliée'],
    available: false,
  },
  {
    id: 6,
    title: 'Cryptographie',
    tagline: 'Cacher, prouver, vérifier : les maths au service des secrets.',
    program: ['Hash et empreintes', 'Chiffrement symétrique et asymétrique', 'Stocker des mots de passe', 'Gestionnaires de mots de passe'],
    available: false,
  },
  {
    id: 7,
    title: 'Défense',
    tagline: 'Voir venir, bloquer, durcir, détecter.',
    program: ['Lire et centraliser les journaux', 'Pare-feu en profondeur', 'Durcissement', 'Détection d\'intrusion'],
    available: false,
  },
  {
    id: 8,
    title: 'Terrain',
    tagline: 'Passer du labo simulé à la vraie pratique, légalement.',
    program: ['CTF : mode d\'emploi', 'TryHackMe : par où commencer', 'HackTheBox : la méthode', 'Prendre des notes et écrire un rapport'],
    available: false,
  },
]
