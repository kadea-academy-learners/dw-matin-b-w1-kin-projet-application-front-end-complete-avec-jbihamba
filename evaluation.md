# 📊 Évaluation automatique — Projet de fin de module 7 (React)

> Générée le 2026-12-14 13:33 UTC · commit `5b320b2` · **application sans nom** · sujet non reconnu · Tailwind CSS · évaluation déterministe basée uniquement sur le brief, la fiche du sujet et le barème.

## Note : **0 / 18** · **0 / 20** · Débutant : Insuffisant

Fonctionnalités : **0 / 10** · Compétence C3 ❌ **non validée** (moins de 12 / 18)

> ⚠️ Le dossier `.github/` a été modifié par l'apprenant (`eaceeea chore: modèle du module 8 (contrat, barème, explications, évaluateur)`, `7e8e2f9 Initial commit`, `90705f2 Ajout des fichiers du projet (template)`) : le coach vérifiera ce résultat.

> ⚠️ Contrat technique : `sujet` vaut "" : choisis parmi `notes`, `contacts`, `tableau`, `social`, `messagerie`, `streaming`. · `nom` est vide : donne un nom à ton application. · `pages` doit être l'adresse GitHub Pages de ton application (https://pseudo.github.io/depot/). · Aucun fichier `.jsx` dans `src/components/` : un composant par fichier.

## 1. Fonctionnalités de la fiche

_Aucune fonctionnalité testée : le sujet de `projet.json` est absent ou inconnu._

## 2. Vérifications techniques

| Vérification | Résultat | Détail |
|---|:-:|---|
| `npm install` | ✅ | OK |
| `npm run build` | ✅ | OK |
| `npm run lint` | ✅ | Aucune erreur |
| JSX sémantique | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Labels | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Accessibilité Lighthouse | ➖ | Lighthouse n'a pas pu s'exécuter. |
| Responsive 375 px | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Responsive 768 px | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Responsive 1280 px | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Clavier | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Arbre des composants | ❌ | Aucune racine React dans la page. |
| Premier lancement : Données de démonstration | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Premier lancement : Clé | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Rechargement (F5) | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Injection HTML | ➖ | le sujet de `projet.json` est absent ou inconnu. |
| Console | ✅ | Aucune erreur, aucun avertissement React |
| Fonctions de donnees.js | ❌ | 0/1 : Sujet inconnu : renseigne `sujet` dans projet.json. |
| Commits | ❌ | 4 commit(s) sur 3 jour(s) (15 sur 6 jours attendus) |
| README | ❌ | Le README est encore celui du template : présente TON application. |
| GitHub Pages | ❌ | Adresse GitHub Pages absente de projet.json. |

<sub>Code analysé : 4 fichier(s) de src/, 1 composant(s), 0 useState · styles : Tailwind CSS (0 jeton(s) @theme).</sub>

## 3. Barème officiel (/18)

| Critère | Niveau | Points /3 | Feedback |
|---|---|:-:|---|
| Intégration JSX/CSS et responsive | Débutant : Insuffisant (7 %) | **0** | Interface faite de div, aucune adaptation au mobile, débordement horizontal à toutes les largeurs.<br>_Lighthouse n/a · débordements 3/3 · Tailwind CSS_<br>À corriger : Accessibilité Lighthouse : null / 100 (90 attendu). le sujet de `projet.json` est absent ou inconnu. le sujet de `projet.json` est absent ou inconnu. |
| Interface (UI) et expérience utilisateur (UX) | Débutant : Insuffisant (20 %) | **0** | Interface brute ; l'utilisateur reste bloqué ou perd des données sans avertissement.<br>_Tous les éléments d'UX sont présents · la ressemblance avec le produit est appréciée par le coach_<br>À corriger : `nom` est vide : donne un nom à ton application. Aucun logo (`<img>` ou `<svg>`) dans le `<header>`. Finitions : 0/4 (:hover, :focus-visible, :active, transition — ou hover:, focus-visible:, active:, transition). |
| Fonctionnalités et CRUD | Débutant : Insuffisant (0 %) | **0** | Moins de 5 fonctionnalités fonctionnent.<br>_0/10 fonctionnalités · CRUD incomplet ()_ |
| Composants, props et composition | Débutant : Insuffisant (45 %) | **0** | Tout le code dans App.jsx, ou une simple copie du HTML du module 6 sans découpage.<br>_0 composants · réutilisé : — · children : — · fiche 0 % · plafonné à 0 : aucun composant dans src/components/ : tout le code est dans App.jsx_<br>À corriger : 0 composant(s) dans `src/components/` : au moins 8 attendus (un par rôle : en-tête, formulaire, carte, liste, modale…). L'arbre React affiché ne contient que 0 composant(s) : aucun. Aucun composant utilisé à deux endroits avec des props différentes (ex. `<Bouton variante="danger">` et `<Bouton variante="discret">`). |
| État, événements et persistance | Débutant : Insuffisant (35 %) | **0** | Aucune persistance, ou l'application ne réagit pas aux actions.<br>_Clé ❌ · démo ❌ · rechargement ❌ · 0 useState · mutations 0 · plafonné à 0 : pas d'application React_<br>À corriger : Aucune application React détectée dans la page (`createRoot` dans src/main.jsx). `charger()` n'est pas appelé dans `useState(...)` : `useState(() => charger() ?? creerDonneesDemo())`. `sauvegarder()` n'est appelé dans aucun `useEffect` : `useEffect(() => sauvegarder(etat), [etat])`. |
| Bonnes pratiques, Git, déploiement et documentation | Débutant : Insuffisant (45 %) | **0** | Faille d'injection, application pas en ligne, tout le code en un seul commit, ou incapable d'expliquer son propre code.<br>_4 commits · 3 jours · lint ✅ · console 0 message(s) · la démo orale est évaluée par le coach · plafonné à 0 : application pas en ligne_<br>À corriger : 4 commit(s) sur 3 jour(s) : au moins 15 commits sur 6 jours attendus. Adresse GitHub Pages absente de projet.json. Le README est encore celui du template : présente TON application. |
| **Total** | Débutant : Insuffisant | **0 / 18** | Note sur 20 : **0** |

## Comment lire cette évaluation

| Statut | Signification |
|---|---|
| ⬜ Absente | Les éléments `data-test` de la fiche sont introuvables |
| ❌ Erreur JavaScript | Une exception s'est produite pendant le scénario |
| 🟠 Partielle | Au moins une vérification du scénario échoue (cas limites compris) |
| ✅ Fonctionne | Toutes les vérifications du scénario réussissent, sans rechargement de page |

L'application est construite avec `npm run build`, puis testée dans un build de développement (StrictMode et avertissements React actifs). Chaque scénario part d'un localStorage vide (données de démonstration). Chaque critère est noté de 0 à 3 à partir des vérifications ci-dessus, puis plafonné selon les règles du barème (ex. état modifié avec `push` → 1 au plus ; faille d'injection ou build en échec → 0). Note sur 20 = total sur 18 × 10 ÷ 9 ; compétence C3 validée à partir de 12 / 18, sans aucun critère à 0.

> ℹ️ Le coach complète cette évaluation : ressemblance avec le produit d'origine, React DevTools, démo comparant ta version vanilla et ta version React, explication de ton code. Corrige, commit, merge sur `develop` et push : l'évaluation est relancée automatiquement.
