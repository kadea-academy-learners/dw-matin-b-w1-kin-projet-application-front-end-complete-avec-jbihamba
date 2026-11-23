# Barème — Projet de fin de module 7

Six critères, chacun noté de 0 à 3 points : **Avancé** 3 pts, **Compétent : Satisfaisant** 2 pts,
**En développement : À améliorer** 1 pt, **Débutant : Insuffisant** 0 pt. Les deux premiers portent sur
l'intégration, l'UI et l'UX, le troisième sur les fonctionnalités, les deux suivants sur React (composants, props,
état), le dernier sur les bonnes pratiques et la documentation. Par rapport au module 6, les critères 4 et 5 sont
réécrits pour React, et le critère 6 ajoute la console React, le déploiement d'un build et la comparaison avec ta
version vanilla. Les styles s'écrivent **en CSS classique ou avec Tailwind CSS** : les deux sont notés de la même façon.

## Critères

### 1. Intégration JSX/CSS et responsive
Évalue la capacité à produire une interface accessible et adaptée à tous les écrans.
Preuves : les composants, le CSS ou les classes Tailwind, le rapport du workflow (Lighthouse, captures à 375, 768 et 1280 px).

| Niveau | Description |
|---|---|
| **3 — Avancé** | JSX sémantique (header, nav, main, footer, un seul h1), un label relié par htmlFor à chaque champ, accessibilité Lighthouse d'au moins 90, tout au clavier avec un focus visible. Aucun défilement horizontal aux trois largeurs ; Flexbox et Grid choisis à bon escient ; couleurs et espacements en variables CSS, **ou en jetons `@theme` avec Tailwind** (palette propre, pas de valeurs arbitraires `bg-[#…]` répétées). |
| **2 — Compétent** | Structure sémantique et responsive corrects. Lighthouse entre 80 et 89, ou un défaut de mise en page à une seule largeur. |
| **1 — En développement** | Sémantique partielle (div à la place de nav ou main, champs sans label). Application difficile à utiliser sur mobile. Valeurs CSS répétées en dur (ou valeurs arbitraires Tailwind répétées). |
| **0 — Débutant** | Interface faite de div, aucune adaptation au mobile, débordement horizontal à toutes les largeurs. |

### 2. Interface (UI) et expérience utilisateur (UX)
Évalue la capacité à reproduire une interface professionnelle et à guider l'utilisateur.
Preuves : l'application en ligne, la démo.

| Niveau | Description |
|---|---|
| **3 — Avancé** | L'interface évoque immédiatement le produit d'origine, avec sa propre identité (nom, logo, palette). Finitions soignées : états hover, focus, active, transitions (en CSS ou avec les variantes Tailwind `hover:`, `focus-visible:`, `active:`, `transition`). États vides, confirmation avant suppression, notification après chaque action, messages d'erreur précis ; aucun parcours bloquant. |
| **2 — Compétent** | Interface fidèle et cohérente, mais finitions inégales, ou un élément d'UX manquant. |
| **1 — En développement** | Ressemblance lointaine avec le produit, incohérences de couleurs ou d'espacements, plusieurs éléments d'UX manquants. |
| **0 — Débutant** | Interface brute ; l'utilisateur reste bloqué ou perd des données sans avertissement. |

### 3. Fonctionnalités et CRUD
Évalue la capacité à livrer une application complète, conforme à son cahier des charges.
Preuves : les 10 fonctionnalités du sujet, le rapport du workflow, la vérification du coach.

| Niveau | Description |
|---|---|
| **3 — Avancé** | Les 10 fonctionnalités fonctionnent, sans rechargement de page. Créer, afficher, modifier et supprimer marchent dans tous les cas testés, y compris les cas limites (champ vide, liste vide). |
| **2 — Compétent** | 8 ou 9 fonctionnalités fonctionnent, et le CRUD est complet. |
| **1 — En développement** | 5 à 7 fonctionnalités fonctionnent, ou le CRUD est incomplet. |
| **0 — Débutant** | Moins de 5 fonctionnalités fonctionnent. |

### 4. Composants, props et composition
Évalue la capacité à structurer une interface en composants réutilisables et à transmettre des données entre eux.
Preuves : `src/components/`, `src/donnees.js`, l'arbre des composants dans les React DevTools.

| Niveau | Description |
|---|---|
| **3 — Avancé** | Au moins 8 composants, un par fichier, nommés par leur rôle. Au moins un composant réutilisé avec des props différentes et un composant qui utilise children. Props déstructurées, jamais modifiées ; les données descendent par les props, les actions remontent par des fonctions reçues en props. Composants purs. Fonctions de données pures dans donnees.js, sans React, avec find, filter, map, some, tri sur une copie et reduce. Règles de code Kadea respectées. |
| **2 — Compétent** | Découpage correct, mais un ou deux composants trop gros (plus de 150 lignes), ou de la logique de données mélangée au JSX, ou une méthode de tableau absente. |
| **1 — En développement** | Deux à quatre composants géants ; JSX copié-collé au lieu d'un composant avec des props ; composant déclaré à l'intérieur d'un autre. |
| **0 — Débutant** | Tout le code dans App.jsx, ou une simple copie du HTML du module 6 sans découpage. |

### 5. État, événements et persistance
Évalue la capacité à gérer un état local, à le lier aux actions de l'utilisateur et à le conserver.
Preuves : App.jsx et les composants, `src/stockage.js`, le test de rechargement du workflow.

| Niveau | Description |
|---|---|
| **3 — Avancé** | État minimal avec useState, placé au bon niveau (parent commun quand plusieurs composants en ont besoin) ; valeurs dérivées calculées pendant le rendu ; mises à jour sans modifier l'état existant ; formulaires contrôlés avec onSubmit et preventDefault() ; listes avec des key stables. Persistance sous la clé `kadea-react-<sujet>` : lecture à l'initialisation de l'état, sauvegarde dans un useEffect, données de démonstration au premier lancement ; tout l'état survit au rechargement. |
| **2 — Compétent** | Un seul écart : une valeur dérivée stockée en double, une partie de l'état non sauvegardée, ou des key basées sur l'index. |
| **1 — En développement** | État modifié directement (push, splice) avec des bugs d'affichage, DOM manipulé à la main, persistance partielle ou erreur au premier lancement. |
| **0 — Débutant** | Aucune persistance, ou l'application ne réagit pas aux actions. |

### 6. Bonnes pratiques, Git, déploiement et documentation
Évalue la rigueur professionnelle et l'aisance à présenter son travail.
Preuves : la console, le linter, l'historique Git, l'application en ligne, le README, la démo orale.

| Niveau | Description |
|---|---|
| **3 — Avancé** | Aucune erreur ni aucun avertissement React dans la console ; jamais de dangerouslySetInnerHTML ni de manipulation du DOM ; npm run lint sans erreur ; au moins 15 commits sur au moins 6 jours, aux messages explicites, sans node_modules ; application construite et en ligne à l'adresse de projet.json ; README complet avec une partie « Du JavaScript vanilla à React » ; démo claire qui compare les deux versions et défend les choix techniques (dont le choix CSS classique ou Tailwind). |
| **2 — Compétent** | Un de ces éléments est faible. |
| **1 — En développement** | Deux ou trois sont faibles, par exemple des commits regroupés en fin de projet ou un README succinct. |
| **0 — Débutant** | Faille d'injection, application pas en ligne, tout le code en un seul commit, ou incapable d'expliquer son propre code. |

## Total

| Total sur 18 | Note sur 20 | Niveau global |
|---|---|---|
| 16 à 18 | 17,8 à 20 | Avancé |
| 12 à 15 | 13,3 à 16,7 | Compétent : Satisfaisant |
| 7 à 11 | 7,8 à 12,2 | En développement : À améliorer |
| 0 à 6 | 0 à 6,7 | Débutant : Insuffisant |

Conversion : note sur 20 = total sur 18 × 10 ÷ 9. La compétence C3 est validée à partir de 12 sur 18, sans aucun
critère à 0.

## Ce que vérifie le workflow et ce que vérifie le coach

| Critère | Workflow (automatique) | Coach |
|---|---|---|
| 1. Intégration | sémantique de la page rendue, labels, Lighthouse, 3 largeurs, clavier, variables CSS ou jetons `@theme`, Flexbox et Grid | Flexbox et Grid « à bon escient » |
| 2. UI / UX | nom, logo, finitions (CSS ou variantes Tailwind), états vides, confirmation, notifications, erreurs | ressemblance avec le produit, cohérence |
| 3. Fonctionnalités | les 10 scénarios de la fiche, CRUD, cas limites | confirmation pendant la démo |
| 4. Composants | nombre et fichiers, arbre affiché, réutilisation, children, props, composants imbriqués, taille, `donnees.js` | nommage par rôle, JSX copié-collé, pureté |
| 5. État | useState, lecture / sauvegarde, rechargement, mutations, key, formulaires contrôlés, valeurs dérivées, DOM | état placé au bon niveau |
| 6. Bonnes pratiques | console, lint, injection, Git, build, GitHub Pages, README | démo orale, explication du code |
