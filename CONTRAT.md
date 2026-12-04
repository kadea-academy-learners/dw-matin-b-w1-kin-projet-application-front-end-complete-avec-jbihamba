# Contrat technique — Projet de fin de module 8 (React Router, API, formulaires, contexte)

Tu reprends **ton projet du module 7** (même sujet, mêmes 10 fonctionnalités) et tu en changes l'architecture :
plusieurs pages, des données qui viennent d'une API json-server, des formulaires solides et un état partagé.

L'évaluation automatique installe ton projet, le construit (`npm run build`), lance le linter, démarre ton API
avec **une copie** de ton `db.json`, ouvre ton application dans un vrai navigateur (Chromium), visite tes pages,
coupe l'API, ralentit le réseau, joue les 10 fonctionnalités de ta fiche et lit ton code et ton `EXPLICATIONS.md`.
Pour qu'elle trouve tes éléments, respecte **ce contrat** et **la fiche de ton sujet** (`fiches/`).

> Le contrat impose des **noms** (fichiers, attributs `data-test`, scripts), jamais un design.
> Les attributs `data-test` de ta fiche sont **les mêmes qu'au module 7** : garde-les en découpant tes pages.

## 1. Fichiers imposés

```
db.json                l'API : une ressource par liste de ta fiche (contacts, notes, discussions…), id en chaînes
package.json           scripts dev, api, build, lint, preview ; json-server en devDependencies
package-lock.json      commité : l'évaluation installe avec npm ci
vite.config.js         garde la configuration du module 7
eslint.config.js       règles React et règles de code Kadea (ne les désactive pas)
index.html             <div id="root"> et <script type="module" src="/src/main.jsx">
EXPLICATIONS.md        une fiche par fonction et par composant de src/ (voir section 8)
projet.json            ta fiche d'identité (même fichier qu'au module 7)
README.md              voir section 9
src/main.jsx           StrictMode, BrowserRouter, le fournisseur du contexte, <App />
src/App.jsx            les routes (Routes / Route), rien d'autre
src/api.js             URL_API et TOUTES les requêtes fetch : le SEUL fichier qui connaît l'adresse de l'API
src/donnees.js         les fonctions pures de ta fiche (filtrer, trier, calculer) : ni React, ni DOM, ni fetch
src/contexte/          le contexte, son fournisseur et son hook personnalisé
src/pages/             au moins 4 pages, UN composant par fichier (Accueil.jsx, DetailContact.jsx, PageIntrouvable.jsx…)
src/components/        les composants réutilisables, UN par fichier
```

`src/stockage.js` disparaît (ou ne garde qu'une préférence, comme le thème). `node_modules/` et `dist/` ne sont
**jamais** commités.

## 2. Les scripts

```json
"scripts": {
  "dev": "vite",
  "api": "json-server db.json",
  "build": "vite build",
  "lint": "eslint .",
  "preview": "vite preview"
}
```

Deux terminaux : `npm run api` (http://localhost:3000) et `npm run dev` (http://localhost:5173).
L'évaluation lance json-server sur le port indiqué dans `URL_API` (3000 par défaut).

## 3. Routage (React Router 8)

- `BrowserRouter` dans `main.jsx` ; tout est importé depuis **`react-router`** (jamais `react-router-dom`).
- Au moins **4 pages**, une par fichier dans `src/pages/`, dont :
  - une **page de détail** avec un paramètre (`/contacts/:id`), qui lit l'`id` avec `useParams` ;
  - une **page 404** sur la route `path="*"`, avec `data-test="page-404"`.
- Une **route parente** sans `path` (ou `path="/"`) qui affiche la mise en page commune (en-tête, `<nav>`, pied de
  page) et `<Outlet />`.
- Les liens internes sont des `<Link>` ou des `<NavLink>`, **jamais** `<a href="/…">` (qui recharge la page).
  La navigation principale utilise `NavLink` (React Router ajoute `aria-current="page"` au lien actif).
- `useNavigate` après au moins une action (après une création, une suppression ou un bouton « Retour »).
- Au moins **un filtre ou une recherche dans l'adresse** avec `useSearchParams` (`/?q=mbote`, `/?etiquette=e-1`).
  Si tu gardes `data-test="recherche"` sur la page d'accueil, la saisie doit changer l'adresse.
- Page de détail d'un élément qui n'existe pas (`/contacts/xyz`) : un message clair avec `data-test="introuvable"`.

Toutes les adresses doivent marcher **tapées à la main** ou après un rechargement (F5), pas seulement en cliquant.

## 4. Les données viennent de l'API

- `db.json` contient tes données de démonstration (reprises de `creerDonneesDemo()`), avec des `id` en **chaînes**.
- `src/api.js` : `export const URL_API = 'http://localhost:3000';` **une seule fois**, puis une fonction par requête
  (`chargerContacts()`, `chargerContact(id)`, `creerContact(contact)`, `modifierContact(id, champs)`,
  `supprimerContact(id)`…). Chaque fonction vérifie `reponse.ok` et lève une erreur sinon.
- Les composants **n'écrivent jamais** d'adresse et n'appellent jamais `fetch` : ils appellent les fonctions de `api.js`.
- Chaque lecture se fait dans un `useEffect`, avec **trois états** :

| Attribut | Élément | Quand |
|---|---|---|
| `data-test="chargement"` | élément avec `role="status"` | pendant que la requête attend la réponse |
| `data-test="erreur-chargement"` | n'importe quel élément | quand l'API ne répond pas (arrêtée, erreur réseau, statut ≠ 2xx) |
| `data-test="reessayer"` | `<button>` dans `erreur-chargement` | relance la requête, **sans recharger la page** |
| `data-test="introuvable"` | n'importe quel élément | page de détail d'un élément qui n'existe pas (réponse 404) |

- La page de détail charge **son** élément par son `id` : `[id]` dans les dépendances, et une **fonction de
  nettoyage** qui ignore la réponse d'une requête devenue inutile (`let annule = false; … return () => { annule = true; };`).
- Chaque création, modification ou suppression est envoyée à l'API (`POST`, `PATCH` ou `PUT`, `DELETE`), et
  l'interface est mise à jour **après la réponse** du serveur (avec ce que renvoie le serveur pour une création).
- `localStorage` n'est plus utilisé pour les données (une préférence, comme le thème, reste permise).

## 5. Formulaires

- Toujours un `<form onSubmit={…}>` avec `event.preventDefault()`, un bouton `type="submit"`, un `<label htmlFor>`
  par champ et l'attribut **`name`** imposé par ta fiche.
- Un **seul objet d'état** par formulaire (`const [valeurs, setValeurs] = useState({ prenom: '', … })`) et un
  **gestionnaire unique** : `setValeurs({ ...valeurs, [event.target.name]: event.target.value })`.
- Une **fonction de validation** nommée `valider…` (`validerContact(valeurs)`) qui renvoie un objet d'erreurs par
  champ (`{ telephone: 'Numéro congolais attendu' }`). Chaque message s'affiche **sous son champ**, avec
  `data-test="erreur"`. Une saisie invalide n'envoie **aucune** requête.
- Un **état d'envoi** : pendant la requête, le bouton d'envoi est `disabled` et affiche un texte d'attente ; en cas
  d'échec, un message `data-test="erreur-envoi"` s'affiche et **les champs gardent leur valeur**.
- Au moins un formulaire de **création** et un formulaire de **modification** (pré-rempli).
- Le formulaire peut être une page (`/contacts/nouveau`) ou une fenêtre modale. Le bouton ou le lien qui l'ouvre
  garde le `data-test` de ta fiche (`contact-nouveau`…). Après une création réussie, ramène l'utilisateur vers la
  liste ou vers la fiche de l'élément créé.

## 6. État partagé avec un contexte

- `src/contexte/` contient : le contexte (`createContext`), le **fournisseur** (un composant qui contient l'état et
  le donne au contexte) et un **hook personnalisé** `use…()` qui lit le contexte avec `useContext`.
- Le fournisseur est placé dans `main.jsx`, **à l'intérieur** de `BrowserRouter`, autour de `<App />`.
- Le contexte porte une information utilisée par des composants **éloignés, sur plusieurs pages** (voir le brief :
  une idée par sujet). Elle ne passe plus de props en props.
- Le reste de l'état reste au bon niveau : `useState` local quand un seul composant en a besoin.

## 7. Ce qui ne change pas depuis le module 7

- Les **attributs `data-test` de ta fiche** et les attributs communs : `recherche`, `compteur`, `etat-vide`,
  `notification` (avec `role="status"`), `erreur`, `confirmation` (avec `confirmer` et `annuler`), `modale`, `fermer`.
- Une fiche affichée comme une page garde `data-test="fiche"`. Les éléments de liste gardent `data-id={element.id}`.
- Composants : fonctions fléchées en PascalCase, un par fichier, props déstructurées et jamais modifiées, aucun
  composant déclaré dans un autre, au plus 150 lignes.
- État : jamais modifié directement (`push`, `splice`, `sort` en place), valeurs dérivées calculées au rendu,
  `key={element.id}`, formulaires contrôlés.
- **Le DOM appartient à React** : jamais `querySelector`, `innerHTML`, `addEventListener` dans les composants,
  jamais `dangerouslySetInnerHTML`.
- Règles de code Kadea : `const` / `let`, jamais `var`, `===`, fonctions fléchées, gabarits littéraux,
  `npm run lint` sans erreur et sans `eslint-disable`, aucune erreur ni avertissement React dans la console.

## 8. `EXPLICATIONS.md`

Le modèle est à la racine de ton dépôt. **Une fiche par fonction et par composant** de `src/` (pages, composants,
contexte, hook, fonctions de `api.js` et de `donnees.js`). Chaque fiche :

```markdown
### NomDeLaFonction — src/chemin/du/fichier.jsx

**Rôle :** …
**Paramètres :** …
**Ce qu'elle renvoie :** …
**Pourquoi ce choix :** …
**Si je l'enlève :** …
**Mes questions :** …
```

- Le titre `###` commence par le **nom exact** de la fonction ou du composant : l'évaluation vérifie qu'il ne
  manque aucune fiche.
- Chaque rubrique est remplie avec **tes mots** (au moins une phrase). « Mes questions » peut dire « Aucune ».
- Les fiches sont rangées dans les quatre sections du modèle (Routage, API et effets, Formulaires et envoi, État
  partagé), plus une section « Autres composants et fonctions ».
- L'évaluation automatique mesure la **couverture** (fiches présentes et complètes). Le **coach** juge la qualité
  des explications et les confirme à la défense.

## 9. README

1. Le nom de l'application et le produit qui l'inspire ;
2. comment lancer le projet (les deux terminaux) ;
3. la liste des pages et de leurs adresses ;
4. les ressources de l'API et les requêtes utilisées ;
5. une section **« Du module 7 au module 8 »** : ce que tu as changé et pourquoi ;
6. une section **« Ce que j'ai fait avec l'IA »** : ce que tu lui as demandé, ce que tu as corrigé ou compris ensuite ;
7. ce qui fonctionne, ce qui reste à améliorer.

## 10. Git

- Tu travailles sur **`develop`** et tu fusionnes sur `main` pour rendre. Le tag **`fin-module-7`** marque ton point
  de départ : seuls les commits faits **après** comptent.
- Au moins **15 commits sur au moins 6 jours**, aux messages explicites (`feat: page de détail avec useParams`).

## 11. Ce que vérifie l'évaluation automatique

| Vérification | Comment |
|---|---|
| Installation, build, lint | `npm ci`, `npm run build`, `npm run lint` |
| API | `db.json` valide, id en chaînes, json-server lancé sur une copie de `db.json` |
| Routage | routes dans le code, chaque adresse ouverte directement, page 404, détail inexistant, `NavLink` actif, navigation sans rechargement, recherche dans l'adresse |
| Chargement et erreurs | réseau ralenti : `chargement` visible ; API coupée : `erreur-chargement` puis `reessayer` sans rechargement |
| Requêtes | toutes dans `src/api.js`, `reponse.ok` vérifié, `POST` / `PATCH` ou `PUT` / `DELETE` envoyés pendant les scénarios |
| Effets | lectures dans des `useEffect`, dépendances, nettoyage de la page de détail, aucune boucle de requêtes |
| Formulaires | objet d'état, gestionnaire `[name]`, fonction `valider…`, bouton désactivé pendant l'envoi |
| Contexte | `createContext`, fournisseur dans `BrowserRouter`, hook `use…`, utilisé dans plusieurs fichiers |
| Les 10 fonctionnalités | un scénario par fonctionnalité de ta fiche, chacun avec une API remise à zéro |
| Rechargement (F5) | une donnée créée est toujours là après le rechargement : elle vient bien de l'API |
| Injection | `<img src=x onerror=…>` saisi dans un formulaire ne devient **jamais** une balise |
| Console | aucune erreur ni aucun avertissement React pendant les scénarios |
| `EXPLICATIONS.md` | une fiche complète pour chaque fonction et chaque composant de `src/` |
| Git et README | 15 commits sur 6 jours après `fin-module-7`, sections du README |

La note automatique porte sur l'**intégration** (8 points sur 24) et donne la **couverture** de tes explications.
Les 16 points d'explication sont attribués par le coach, à partir de `EXPLICATIONS.md` et de ta défense.

> Ne modifie pas le dossier `.github/` : il contient l'évaluateur. Toute modification est signalée au coach.
