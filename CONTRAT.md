# Contrat technique — Projet de fin de module 7 (React)

Tu reprends **le même sujet qu'au module 6**, cette fois en React. L'évaluation automatique installe ton projet,
le construit (`npm run build`), lance le linter, ouvre ton application dans un vrai navigateur (Chromium), clique,
tape au clavier, recharge la page et lit ton code. Pour qu'elle trouve tes éléments, respecte **ce contrat** et
**la fiche de ton sujet** (`fiches/`). Sans lui, une fonctionnalité qui marche peut être notée « Absente ».

> Le contrat impose des **noms** (fichiers, attributs `data-test`, clé de stockage, fonctions), jamais un design.
> Les attributs `data-test` sont **les mêmes qu'au module 6** : ton ancienne version t'aide à vérifier les tiens.

## 1. Fichiers imposés

```
index.html             la page Vite : <div id="root"> et <script type="module" src="/src/main.jsx">
package.json           scripts dev, build, lint, preview (garde ceux du template)
package-lock.json      commité : l'évaluation installe avec npm ci
vite.config.js         base: './' (le build marche sur GitHub Pages)
eslint.config.js       règles React et règles de code Kadea (ne les désactive pas)
public/                fichiers copiés tels quels (favicon.svg : remplace-le par ton logo)
src/main.jsx           createRoot(...).render(<StrictMode><App /></StrictMode>)
src/App.jsx            l'état principal (useState), sa sauvegarde (useEffect) et l'assemblage des composants
src/components/        au moins 8 composants, UN par fichier .jsx, nommé comme le composant (CarteNote.jsx)
src/donnees.js         le modèle et les fonctions de ta fiche, exportées et pures : ni React, ni DOM
src/stockage.js        CLE_STOCKAGE, charger(), sauvegarder() : le SEUL fichier qui touche à localStorage
src/index.css          tes styles : CSS classique, Tailwind CSS, ou les deux
projet.json            ta fiche d'identité (voir ci-dessous)
README.md              présentation, captures, liens, comparaison vanilla / React
captures/              tes captures d'écran (375, 768 et 1280 px)
```

`node_modules/` et `dist/` ne sont **jamais** commités (ils sont dans `.gitignore`).

## 2. `projet.json`

```json
{
  "sujet": "notes",
  "nom": "KinNotes",
  "apprenant": "Prénom Nom",
  "github": "ton-pseudo-github",
  "pages": "https://ton-pseudo-github.github.io/nom-du-depot/",
  "demo": "https://lien-vers-ta-video-ou-ta-presentation",
  "vanilla": "https://github.com/ton-pseudo-github/ton-projet-du-module-6"
}
```

| Clé | Valeur |
|---|---|
| `sujet` | le même qu'au module 6 : `notes`, `contacts`, `tableau`, `social`, `messagerie` ou `streaming` |
| `nom` | le nom de **ton** application (pas « Google Keep », « Trello », « Netflix »…) |
| `pages` | l'adresse GitHub Pages de ton application **construite**, se terminant par `/` |
| `vanilla` | l'adresse de ton projet du module 6 (dépôt GitHub ou GitHub Pages), pour la comparaison |

## 3. Composants, props et composition

- Un composant = une fonction fléchée nommée en PascalCase, dans **son propre fichier** de `src/components/` :
  `const CarteNote = ({ note, onSupprimer }) => ( … ); export default CarteNote;`
- **Props déstructurées** dans les paramètres, **jamais modifiées**. Les données descendent par les props ;
  les actions remontent par des fonctions reçues en props (`onCreer`, `onSupprimer`…).
- Au moins **un composant réutilisé avec des props différentes** (ex. `<Bouton variante="danger">` et
  `<Bouton variante="discret">`, ou `<GrilleNotes titre="Épinglées">` et `<GrilleNotes titre="Autres">`).
- Au moins **un composant qui reçoit `children`** (ex. `<Modale titre="…">…</Modale>`).
- **Jamais un composant déclaré à l'intérieur d'un autre** : il serait recréé (et son état perdu) à chaque rendu.
- Composants **purs** : pas de `Date.now()`, `Math.random()` ni de modification d'une variable extérieure
  pendant le rendu ; ces appels vont dans les gestionnaires d'événements.
- Au plus **150 lignes** par composant. Les filtres, tris et calculs vont dans des fonctions de `donnees.js`.

## 4. État, événements et persistance

- `useState` pour l'état minimal, placé dans le **parent commun** des composants qui en ont besoin (souvent `App`).
- **Valeurs dérivées** (liste filtrée, compteurs) calculées pendant le rendu, jamais stockées dans un second état
  ni recopiées avec un `useEffect`.
- **Jamais de modification de l'état existant** (`push`, `splice`, `sort` en place, `etat.x = …`) : crée une copie
  (`[...liste, x]`, `{ ...objet, champ }`, `map`, `filter`).
- Formulaires **contrôlés** : chaque champ a `value` (ou `checked`) **et** `onChange` ; le `<form>` a `onSubmit`
  avec `event.preventDefault()`.
- Listes : `key={element.id}`, jamais l'index ni `Math.random()`.
- Persistance sous **une seule clé : `kadea-react-<sujet>`** (ex. `kadea-react-notes`), tout l'état en JSON :

```js
// src/stockage.js
export const CLE_STOCKAGE = 'kadea-react-notes';
export const charger = () => { … };          // l'état sauvegardé, ou null si la clé est absente
export const sauvegarder = (etat) => { … };  // JSON.stringify

// src/App.jsx
const [etat, setEtat] = useState(() => charger() ?? creerDonneesDemo()); // lecture à l'initialisation
useEffect(() => sauvegarder(etat), [etat]);                              // sauvegarde à chaque changement
```

- `creerDonneesDemo()` (dans `donnees.js`) renvoie l'état de démonstration du premier lancement.
- Tout l'état décrit dans ta fiche doit survivre à un rechargement (F5).

## 5. Le DOM appartient à React

- **Jamais** `document.querySelector`, `getElementById` (sauf `#root` dans `main.jsx`), `createElement`,
  `innerHTML`, `textContent =`, `classList`, `style.x =`… React affiche l'état ; toi, tu changes l'état.
- **Jamais** `dangerouslySetInnerHTML` : React échappe le texte pour toi, c'est ta protection contre l'injection.
- Seule exception : un `useRef` pour appeler une méthode du navigateur, comme `showModal()`, `close()` ou `focus()`.

> ⚠️ `<dialog>` et StrictMode : n'écoute pas `onClose` pour fermer ta modale (StrictMode démonte puis remonte
> le composant au premier affichage, ce qui déclenche `close` et referme tout). Écoute `onCancel` (touche Échap)
> avec `event.preventDefault()`, puis ferme la modale en changeant l'état du parent.

## 6. Attributs `data-test` communs (identiques au module 6)

L'évaluation repère tes éléments grâce à l'attribut `data-test` (et `data-id` pour les éléments de liste).
En JSX : `<article data-test="note" data-id={note.id}>`.

| Attribut | Élément | Comportement attendu |
|---|---|---|
| `data-test="recherche"` | `<input type="search">` avec un `<label htmlFor>` | filtre **en direct** (`onChange`) |
| `data-test="compteur"` | n'importe quel élément | contient le **nombre** d'éléments affichés dans la vue courante (ex. « 12 notes ») |
| `data-test="etat-vide"` | n'importe quel élément | affiché **uniquement** quand la liste affichée est vide |
| `data-test="notification"` | élément avec `role="status"` | un message visible après **chaque** action réussie (ajout, modification, suppression…) |
| `data-test="erreur"` | n'importe quel élément | message d'erreur **précis** affiché quand une saisie est refusée |
| `data-test="confirmation"` | `<dialog>` | confirmation avant **chaque** suppression, avec deux boutons `data-test="confirmer"` et `data-test="annuler"` |

Pour la confirmation, `window.confirm()` est aussi accepté. Une suppression sans confirmation est une erreur.
Un même message de notification répété doit être réaffiché : donne-lui une `key` différente à chaque action.

Les boutons d'action d'un élément (`note-modifier`, `contact-supprimer`…) se trouvent **dans** l'élément, ou
dans la fiche / la fenêtre modale qui s'ouvre quand on clique sur l'élément.

## 7. Formulaires

- Toujours un `<form onSubmit={…}>` avec `event.preventDefault()`, et un bouton `type="submit"`.
- Chaque champ a un attribut **`name`** (imposé par la fiche) et un **`<label htmlFor="…">`**.
- Une saisie invalide n'ajoute rien et affiche `data-test="erreur"` (ou une validation HTML native : `required`, `pattern`…).
- Un formulaire de création caché (dans une modale, un panneau…) s'ouvre avec un bouton `data-test="<type>-nouveau"`.
- Les fenêtres modales sont des `<dialog data-test="modale">` (ou un élément visible `data-test="modale"`),
  fermables avec la touche Échap ou un bouton `data-test="fermer"`.

## 8. Styles : CSS classique ou Tailwind CSS

Tailwind CSS v4 est installé dans le template (`@import 'tailwindcss';` dans `src/index.css`). Tu choisis :

| | CSS classique | Tailwind CSS |
|---|---|---|
| Couleurs et espacements en variables | au moins 5 variables dans `:root`, utilisées avec `var(--…)` | ta palette dans `@theme` (au moins 3 jetons : `--color-marque: #e50914;` → `bg-marque`, `text-marque`) |
| Valeurs en dur | une même couleur écrite 3 fois hors de `:root` | une même couleur arbitraire `bg-[#e50914]` écrite 3 fois |
| Flexbox et Grid | `display: flex` et `display: grid` | classes `flex` et `grid` (`md:grid`…) |
| Finitions | `:hover`, `:focus-visible`, `:active`, `transition` | `hover:`, `focus-visible:`, `active:`, `transition` |

Avec Tailwind, écris toujours les **classes complètes** dans le code (`'bg-note-jaune'`, pas `` `bg-note-${couleur}` ``) :
Tailwind ne génère que les classes qu'il trouve écrites en entier. Sans Tailwind, supprime simplement l'`@import`.

## 9. Règles de code

- `const` par défaut, `let` si la valeur change, **jamais `var`** ; toujours `===` / `!==`.
- Fonctions fléchées partout (composants compris), gabarits littéraux `` `${x}` `` pour les textes.
- Dans `donnees.js` : `find`, `filter`, `map`, `some`, `reduce` et un **tri sur une copie**
  (`[...liste].sort(…)` ou `liste.toSorted(…)`), avec un `return` dans chaque callback (ou un retour implicite).
- `npm run lint` termine **sans erreur**, sans `eslint-disable`. Aucune erreur ni aucun avertissement React dans la console.
- Pas de `fetch`, pas d'autre bibliothèque que React (et Tailwind) : pas de routeur, pas de bibliothèque de composants.

## 10. Ce que vérifie l'évaluation automatique

| Vérification | Comment |
|---|---|
| Installation, build, lint | `npm ci`, `npm run build`, `npm run lint` |
| JSX sémantique | `header` / `nav` / `main` / `footer`, un seul `h1`, un label par champ, des `id` uniques (page rendue) |
| Accessibilité | score Lighthouse « Accessibilité » |
| Responsive | 375, 768 et 1280 px : aucune barre de défilement horizontale ; captures d'écran |
| Clavier | la touche Tab atteint chaque contrôle, avec un focus visible |
| Les 10 fonctionnalités | un scénario par fonctionnalité, à partir d'un localStorage vide, dans un build de développement (StrictMode) |
| Composants | `src/components/`, arbre des composants affiché (comme les React DevTools), props, children, réutilisation |
| État | useState, lecture et sauvegarde, mutations, key, formulaires contrôlés, valeurs dérivées |
| Persistance | une action, un rechargement : l'état est conservé ; premier lancement avec démo |
| Injection | `<img src=x onerror=…>` saisi dans chaque formulaire ne doit **jamais** devenir une balise |
| Console | aucune erreur ni aucun avertissement React pendant tous les scénarios |
| Code | fonctions de la fiche, méthodes de tableau, règles de code, `donnees.js` sans React ni DOM |
| Git | au moins 15 commits sur au moins 6 jours différents, aux messages explicites, sans `node_modules` |
| README et GitHub Pages | sections attendues dont « Du JavaScript vanilla à React », build en ligne à l'adresse `pages` |

> Ne modifie pas le dossier `.github/` : il contient l'évaluateur et le déploiement. Toute modification est signalée au coach.
