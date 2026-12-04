<!-- README DU TEMPLATE -->
# Projet de fin de module 8 — Ton application React devient une vraie application front-end

> ⏳ **Attends le feu vert du coach avant de cloner.** Le coach va copier dans ce dépôt ton projet du module 7,
> avec tout son historique (`main` et `develop`). Ce README sera alors remplacé par le tien.

En deux semaines, ton application du module 7 gagne :

1. **plusieurs pages** avec React Router ;
2. **des données qui viennent d'une API** (json-server) au lieu de `localStorage` ;
3. **des formulaires solides** qui enregistrent sur le serveur ;
4. **un état partagé** entre les pages avec un contexte.

Et surtout : **tu expliques chaque ligne de ton code** dans `EXPLICATIONS.md`. Les explications comptent pour
16 points sur 24.

## Quand ton projet du module 7 est arrivé

```bash
git clone <adresse de ce dépôt>
cd <nom du dépôt>
git switch develop      # tu travailles sur develop, comme au module 7
npm install
npm install -D json-server
```

Puis lis, dans cet ordre :

| Fichier | Pour quoi |
|---|---|
| [CONTRAT.md](CONTRAT.md) | les fichiers, les routes, l'API, les attributs `data-test`, ce que vérifie l'évaluation |
| [BAREME.md](BAREME.md) | les 24 points : 8 pour l'intégration, 16 pour les explications |
| [EXPLICATIONS.md](EXPLICATIONS.md) | le modèle de fiche à remplir pour chaque fonction et chaque composant |
| `fiches/` | la fiche de ton sujet (déjà là depuis le module 7) : modèle de données, fonctions, `data-test` |

## Lancer le projet

```bash
npm run api     # terminal 1 : l'API json-server sur http://localhost:3000
npm run dev     # terminal 2 : l'application sur http://localhost:5173
npm run lint    # doit terminer sans erreur
npm run build   # doit réussir
```

## Rendu

- Commits réguliers sur `develop` (au moins 15 sur 6 jours depuis le tag `fin-module-7`), puis merge sur `main`.
- À chaque push sur `develop`, l'évaluation automatique écrit `evaluation.md` : lis-le et corrige.
- Le lien de ton dépôt sur Canvas, puis ta défense de 15 minutes.

> Ne modifie pas le dossier `.github/` : il contient l'évaluateur.
