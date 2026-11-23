<!-- README DU TEMPLATE -->
# Projet de fin de module 7 — Ton application en React

En deux semaines, reconstruis **l'application de ton projet du module 6** (même sujet, mêmes 10 fonctionnalités)
avec **React**, des composants, de l'état et tes données sauvegardées dans **localStorage**. Tu choisis tes
styles : **CSS classique ou Tailwind CSS** (déjà installé). Puis compare tes deux versions.

> ✏️ **Remplace ce README** par celui de ton application (voir « README attendu » plus bas).
> Tant que cette ligne est là, le critère « README » est noté comme non rendu.

## 1. Démarre

```bash
npm install        # une fois, après le clone
npm run dev        # serveur de développement : http://localhost:5173
npm run lint       # doit terminer sans erreur
npm run build      # construit l'application dans dist/
```

Installe aussi l'extension **React Developer Tools** dans ton navigateur : le coach regardera ton arbre de composants.

## 2. Reprends ton sujet

| Sujet | `projet.json` → `sujet` | Fiche |
|---|---|---|
| Notes, comme Google Keep | `notes` | [fiches/1-notes.md](fiches/1-notes.md) |
| Contacts, comme Google Contacts | `contacts` | [fiches/2-contacts.md](fiches/2-contacts.md) |
| Tableau de projet, comme Trello | `tableau` | [fiches/3-tableau.md](fiches/3-tableau.md) |
| Réseau social, comme X | `social` | [fiches/4-social.md](fiches/4-social.md) |
| Messagerie, comme WhatsApp Web | `messagerie` | [fiches/5-messagerie.md](fiches/5-messagerie.md) |
| Streaming, comme Netflix | `streaming` | [fiches/6-streaming.md](fiches/6-streaming.md) |

Ton application garde **son propre nom et son propre logo** : tu reproduis l'expérience, pas la marque.

## 3. Respecte le contrat technique

Lis [CONTRAT.md](CONTRAT.md) **avant de coder** : fichiers imposés, composants, état, clé `kadea-react-<sujet>`,
attributs `data-test` (les mêmes qu'au module 6), CSS ou Tailwind, règles de code. La fiche de ton sujet donne le
modèle de données, les fonctions de `src/donnees.js` et un découpage suggéré en composants.

```
src/main.jsx  src/App.jsx  src/components/  src/donnees.js  src/stockage.js  src/index.css
index.html  package.json  vite.config.js  eslint.config.js  projet.json  README.md  captures/
```

Conseil : commence par copier `donnees.js` de ton module 6 (ajoute `export`), puis découpe ton `index.html` en
composants, du plus grand (`App`) au plus petit (`Bouton`).

## 4. Déploie

1. Settings → Pages → **Source : GitHub Actions**.
2. Merge sur `main` et push : le workflow « Déploiement » construit (`npm run build`) et publie `dist/`.
3. Vérifie l'adresse `https://ton-pseudo.github.io/nom-du-depot/` et recopie-la dans `projet.json` → `pages`.

## 5. Rendu

1. Remplis `projet.json` (sujet, nom, adresse GitHub Pages, lien de la démo, lien de ta version vanilla).
2. Commite **souvent** : au moins 15 commits sur au moins 6 jours, avec des messages explicites
   (`feat: composant CarteNote`, `fix: key stable dans la liste`). Jamais `node_modules`.
3. **Merge sur la branche `develop`, puis push.** Sans ce merge et ce push, pas d'évaluation automatique.
4. Dépose le lien du dépôt et celui de GitHub Pages dans le devoir Canvas.

## 6. Évaluation automatique

À chaque push sur `develop`, GitHub Actions installe ton projet, le construit, lance le linter, puis ouvre ton
application dans un vrai navigateur (build de développement, StrictMode actif) : un scénario pour chacune des 10
fonctionnalités, l'accessibilité (Lighthouse), le responsive (375, 768 et 1280 px), le clavier, la persistance,
l'injection, la console React, l'arbre de tes composants, ton code et ton historique Git. Il écrit `evaluation.md`
à la racine (note /18 et /20, feedback par fonctionnalité et par critère du [barème](BAREME.md)) et des captures
dans `evaluation/`. Récupère-les avec `git pull`.

| Statut d'une fonctionnalité | Signification |
|---|---|
| ⬜ Absente | les éléments `data-test` de la fiche sont introuvables |
| ❌ Erreur JavaScript | une exception s'est produite pendant le scénario |
| 🟠 Partielle | au moins une vérification échoue (cas limites compris : champ vide, liste vide…) |
| ✅ Fonctionne | toutes les vérifications réussissent, sans rechargement de page |

Barème : 6 critères notés de 0 à 3 (/18), note sur 20 = total × 10 ÷ 9. La compétence C3 est validée à partir de
12 / 18, sans aucun critère à 0. Le coach complète l'évaluation : ressemblance avec le produit, React DevTools,
démo de 5 minutes comparant tes versions vanilla et React, explication de ton code.

> Ne modifie pas le dossier `.github/` : il contient l'évaluateur et le déploiement. Toute modification est signalée au coach.

## 7. README attendu

Ton README final doit contenir (au moins 800 caractères) :

- **Présentation / fonctionnalités** : ce que fait ton application, les 10 fonctionnalités ;
- **Captures d'écran** : 375, 768 et 1280 px, rangées dans `captures/` ;
- **Utilisation** : `npm install`, `npm run dev`, l'adresse GitHub Pages ;
- **Choix techniques / composants** : ton arbre de composants, ton état, CSS classique ou Tailwind et pourquoi ;
- **Du JavaScript vanilla à React** (au moins 400 caractères) : compare l'affichage (createElement / JSX),
  les événements, l'état, la persistance et la sécurité de tes deux versions ; ce qui a été plus simple, plus dur ;
- le **lien de la démo** et celui de ta **version vanilla**.

## Avant de rendre

- [ ] `npm run lint` et `npm run build` passent sans erreur.
- [ ] Ma console (et les React DevTools) ne montrent aucune erreur ni aucun avertissement.
- [ ] J'ai ouvert mon application en ligne sur mon téléphone.
- [ ] J'ai vidé localStorage pour tester le premier lancement.
- [ ] J'ai tout fait au clavier, sans la souris.
- [ ] Le dernier `evaluation.md` est au vert, ou je sais pourquoi il ne l'est pas.
- [ ] Mon README a des captures, le lien de démo, le lien vanilla et la partie « Du JavaScript vanilla à React ».
