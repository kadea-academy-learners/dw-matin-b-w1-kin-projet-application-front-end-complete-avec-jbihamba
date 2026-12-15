# 📊 Évaluation automatique — Projet de fin de module 8 (React Router, API, formulaires, contexte)

> Générée le 2026-12-15 08:24 UTC · commit `e7da556` · **application sans nom** · sujet non reconnu · évaluation déterministe basée uniquement sur le contrat, la fiche du sujet et le barème du module 8.

## Intégration : **0 / 8** · Explications : **couverture 0 %** (16 points attribués par le coach)

Fonctionnalités : **0 / 10** · Fiches d'explication complètes : **0 / 1** · Commits depuis l'import du projet du module 7 : **0** sur **0** jour(s)

> ℹ️ Cette note ne porte que sur l'**intégration** (2 points par notion). Les **16 points d'explication** sont attribués par le coach à partir de ton `EXPLICATIONS.md` et de ta défense. Compétence validée à 16 / 24, avec au moins 3 / 4 d'explication sur chacune des 4 notions.

> ⚠️ Contrat technique : `sujet` vaut "" : choisis parmi `notes`, `contacts`, `tableau`, `social`, `messagerie`, `streaming`. · `nom` est vide : donne un nom à ton application. · `db.json` est introuvable : respecte l'arborescence du contrat (section 1). · `src/api.js` est introuvable : respecte l'arborescence du contrat (section 1). · 0 page(s) dans `src/pages/` : au moins 4 attendues, une par fichier. · Aucun fichier `.jsx` dans `src/components/` : un composant par fichier. · `src/contexte/` est vide ou absent : le contexte, son fournisseur et son hook y vivent.

> ⚠️ L'API n'a pas pu démarrer : le sujet de `projet.json` est absent ou inconnu.. Vérifie `db.json`, `json-server` dans les devDependencies et `URL_API` dans `src/api.js`.

## 1. Les 4 notions : intégration (/2 chacune)

| Notion | Niveau | Points /2 | Vérifications | À corriger en priorité |
|---|---|:-:|:-:|---|
| **1. Routage et navigation** | Débutant : Insuffisant | **0** | 3/12 | • Pas de routeur : `BrowserRouter` dans `main.jsx` et des `<Route>` dans `App.jsx`.<br>• 0 page(s) dans `src/pages/` et 0 route(s) : au moins 4 attendues.<br>• Pas de route parente avec `<Outlet />` : l'en-tête, la navigation et le pied de page doivent être communs à toutes les pages. |
| **2. API et effets** | Débutant : Insuffisant | **0** | 5/13 | • `src/api.js` est introuvable : toutes les requêtes vivent dans ce fichier.<br>• L'API ne démarre pas (le sujet de `projet.json` est absent ou inconnu.) : vérifie `db.json` et `URL_API`.<br>• Aucun `useEffect` n'appelle les fonctions de `api.js` : chaque lecture se fait dans un effet. |
| **3. Formulaires et envoi** | Débutant : Insuffisant | **0** | 3/10 | • Aucun `<form onSubmit>`.<br>• `event.preventDefault()` est absent : le formulaire recharge la page.<br>• Aucune fonction `valider…` (ex. `validerContact(valeurs)`) qui renvoie un objet d'erreurs. |
| **4. État partagé et architecture** | Débutant : Insuffisant | **0** | 4/9 | • Tout le code est dans quelques fichiers : un composant par fichier dans `src/components/` et `src/pages/`.<br>• Aucun `createContext` : partage au moins une information avec un contexte.<br>• Le fournisseur du contexte n'est pas placé dans `main.jsx`, à l'intérieur de `BrowserRouter`. |
| **Total intégration** | | **0 / 8** | | Explications : 16 points attribués par le coach |

## 2. Fonctionnalités de la fiche

_Aucune fonctionnalité testée : le sujet de `projet.json` est absent ou inconnu._

## 3. Détail des vérifications

### 1. Routage et navigation

| Vérification | Résultat | Détail |
|---|:-:|---|
| Routeur | ❌ | Pas de routeur : `BrowserRouter` dans `main.jsx` et des `<Route>` dans `App.jsx`. |
| Au moins 4 pages | ❌ | 0 page(s) dans `src/pages/` et 0 route(s) : au moins 4 attendues. |
| Mise en page commune | ❌ | Pas de route parente avec `<Outlet />` : l'en-tête, la navigation et le pied de page doivent être communs à toutes les pages. |
| Page de détail par paramètre | ❌ | Pas de route avec paramètre (`/contacts/:id`) lue avec `useParams`. |
| Liens sans rechargement | ✅ |  |
| Adresses tapées à la main | ➖ | le sujet de `projet.json` est absent ou inconnu. |
| BrowserRouter dans main.jsx | ❌ | `BrowserRouter` doit entourer `<App />` dans `src/main.jsx`. |
| Imports depuis react-router | ✅ |  |
| Lien actif (NavLink) | ❌ | La navigation n'utilise pas `NavLink`. |
| Page 404 | ❌ | Pas de route `path="*"` pour la page 404. |
| Détail « introuvable » | ✅ |  |
| Filtre ou recherche dans l'adresse | ❌ | Aucun `useSearchParams` : garde au moins un filtre ou la recherche dans l'adresse (`/?q=…`). |
| useNavigate après une action | ❌ | Aucun `useNavigate` : ramène l'utilisateur après une création, une suppression ou avec un bouton « Retour ». |

### 2. API et effets

| Vérification | Résultat | Détail |
|---|:-:|---|
| src/api.js | ❌ | `src/api.js` est introuvable : toutes les requêtes vivent dans ce fichier. |
| Données lues sur l'API | ❌ | L'API ne démarre pas (le sujet de `projet.json` est absent ou inconnu.) : vérifie `db.json` et `URL_API`. |
| Pas de données dans localStorage | ✅ |  |
| Lectures dans un useEffect | ❌ | Aucun `useEffect` n'appelle les fonctions de `api.js` : chaque lecture se fait dans un effet. |
| Effets avec dépendances | ✅ |  |
| Boucle | ➖ | le sujet de `projet.json` est absent ou inconnu. |
| Erreurs gérées | ✅ |  |
| Création conservée après F5 | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| db.json présent | ❌ | `db.json` est introuvable à la racine : crée-le à partir de tes données de démonstration. |
| Adresse seulement dans api.js | ❌ | `export const URL_API = 'http://localhost:3000';` manque dans `src/api.js`. |
| reponse.ok vérifié | ❌ | `reponse.ok` n'est jamais vérifié dans `api.js` : `fetch` ne lève pas d'erreur pour un 404 ou un 500. |
| Chargement visible | ✅ |  |
| Réessayer sans recharger | ✅ |  |
| Détail : [id] et nettoyage | ❌ | Aucun effet de lecture n'a de fonction de nettoyage (`return () => { annule = true; }` ou `AbortController`). |

### 3. Formulaires et envoi

| Vérification | Résultat | Détail |
|---|:-:|---|
| Formulaire qui crée | ❌ | Aucun `<form onSubmit>`. |
| preventDefault | ❌ | `event.preventDefault()` est absent : le formulaire recharge la page. |
| Fonction de validation valider… | ❌ | Aucune fonction `valider…` (ex. `validerContact(valeurs)`) qui renvoie un objet d'erreurs. |
| Saisie invalide refusée avec un message | ❌ | Aucun scénario n'a pu tester une saisie invalide. |
| Injection HTML | ✅ |  |
| Un objet d'état, un gestionnaire [name] | ❌ | Pas de gestionnaire unique `[event.target.name]: event.target.value`. |
| Modification envoyée (PATCH ou PUT) | ❌ | Aucune modification n'a envoyé de `PATCH` ou de `PUT` réussi à l'API pendant les scénarios. |
| Suppression envoyée (DELETE) | ❌ | Aucune suppression n'a envoyé de `DELETE` réussi à l'API pendant les scénarios. |
| Bouton désactivé pendant l'envoi | ✅ |  |
| Message d'échec, champs conservés | ✅ |  |

### 4. État partagé et architecture

| Vérification | Résultat | Détail |
|---|:-:|---|
| Composants découpés | ❌ | Tout le code est dans quelques fichiers : un composant par fichier dans `src/components/` et `src/pages/`. |
| createContext | ❌ | Aucun `createContext` : partage au moins une information avec un contexte. |
| Fournisseur dans BrowserRouter | ❌ | Le fournisseur du contexte n'est pas placé dans `main.jsx`, à l'intérieur de `BrowserRouter`. |
| Hook personnalisé use… | ❌ | Pas de hook personnalisé `use…()` qui lit le contexte avec `useContext`. |
| Contexte utilisé sur plusieurs fichiers | ❌ | Le hook du contexte n'est utilisé que dans 0 fichier(s) : un contexte sert à des composants éloignés, sur plusieurs pages. |
| Un composant par fichier | ✅ |  |
| Composants de taille raisonnable | ✅ |  |
| État jamais modifié directement | ✅ |  |
| Le DOM appartient à React | ✅ |  |

### Application

| Vérification | Résultat | Détail |
|---|:-:|---|
| `npm install` | ✅ | OK |
| `npm run build` | ✅ | OK |
| `npm run lint` | ✅ | Aucune erreur |
| Premier lancement : Lecture sur l'API | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Rechargement (F5) | ❌ | le sujet de `projet.json` est absent ou inconnu. |
| Console | ✅ | Aucune erreur, aucun avertissement React |
| Fonctions de donnees.js (fiche, pour information) | ❌ | 0/1 — Sujet inconnu : renseigne `sujet` dans projet.json. Au module 8, une fonction qui fabriquait l'`id` peut disparaître : c'est le serveur qui le donne. |
| Commits | ❌ | 0 commit(s) sur 0 jour(s) depuis l'import du projet du module 7 (15 sur 6 jours attendus) |
| README | ❌ | Le README est encore celui du template : présente TON application. |

<sub>Code analysé : 4 fichier(s) de src/, 1 composant(s), 0 route(s) : .</sub>

## 4. Explications : couverture de `EXPLICATIONS.md`

**0 fiche(s) complète(s) sur 1** fonctions et composants de `src/` (0 %). Une fiche est complète quand ses 6 rubriques sont remplies ; **le coach juge si elles sont justes et écrites avec tes mots**, puis le confirme à ta défense.

| Section du modèle | Fiches | Complètes |
|---|:-:|:-:|
| Routage et navigation | 0 | 0 |
| API et effets | 0 | 0 |
| Formulaires et envoi | 0 | 0 |
| État partagé | 0 | 0 |
| Autres composants et fonctions | 0 | 0 |

**Fiches manquantes (1)** : `App` (src/App.jsx)

## Comment lire cette évaluation

L'application est installée (`npm ci`), construite (`npm run build`) et vérifiée (`npm run lint`). Ton API est lancée avec **une copie** de ton `db.json` sur le port de `URL_API`, puis l'application est ouverte dans Chromium (build de développement, StrictMode actif). L'évaluation ouvre tes adresses directement, ralentit puis coupe l'API, fait échouer un envoi, et joue les 10 fonctionnalités de ta fiche, chacune avec une API remise à zéro.

Chaque notion est notée sur 2 : une vérification **indispensable** manquante → 0 ; une **essentielle** manquante → 1 au plus ; une **secondaire** manquante → 1,5, deux ou plus → 1. Puis les plafonds du barème : projet qui ne se lance pas → 0 partout ; moins de 5 fonctionnalités → 1 au plus ; moins de 10 fonctionnalités, console, lint, commits ou README → 1,5 au plus.

| Statut | Signification |
|---|---|
| ⬜ Absente | Les éléments `data-test` de la fiche sont introuvables |
| ❌ Erreur JavaScript | Une exception s'est produite pendant le scénario |
| 🟠 Partielle | Au moins une vérification du scénario échoue |
| ✅ Fonctionne | Toutes les vérifications du scénario réussissent, sans rechargement de page |

> Corrige, commit, fusionne sur `develop` et push : l'évaluation est relancée automatiquement. Le coach complète cette évaluation par la lecture de ton code, de tes explications et ta défense.
