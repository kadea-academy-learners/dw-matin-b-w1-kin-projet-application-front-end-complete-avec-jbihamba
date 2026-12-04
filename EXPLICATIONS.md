# Explications de mon code

> **Pourquoi ce fichier ?** L'IA, un tutoriel ou un camarade peuvent t'aider à écrire du code. Mais tu réponds de
> **chaque ligne** de ton dépôt. Ce fichier prouve que tu comprends ce que tu as écrit : il compte pour
> **16 points sur 24**, confirmés à ta défense.
>
> **Comment le remplir**
>
> - Une fiche par **fonction** et par **composant** de `src/` : pages, composants, contexte, hook, fonctions de
>   `api.js` et de `donnees.js`.
> - Le titre `###` commence par le **nom exact** de la fonction, suivi de son fichier.
> - Remplis les fiches **le jour même** où tu écris le code, pas la veille du rendu.
> - Écris avec **tes mots**. Si tu ne sais pas remplir une rubrique, c'est que tu n'as pas encore compris :
>   note ta question dans « Mes questions » et pose-la au coach.
> - Supprime la fiche d'exemple quand tu as écrit la tienne.

## Exemple (à supprimer)

### chargerContact (exemple) — src/api.js

**Rôle :** demande à l'API un seul contact grâce à son `id`. La page de détail l'appelle quand elle s'affiche.

**Paramètres :** `id`, l'identifiant du contact. Il vient de l'adresse (`/contacts/a3f9`) : la page le lit avec
`useParams` et me le donne. Sans lui, je ne saurais pas quel contact demander.

**Ce qu'elle renvoie :** une promesse. Elle donne le contact (un objet) si le serveur répond 200, `null` si le
serveur répond 404, et elle lève une erreur pour tout autre statut. La page de détail s'en sert pour choisir entre
afficher le contact, le message « introuvable » ou le message d'erreur.

**Pourquoi ce choix :** je renvoie `null` pour le 404 au lieu de lever une erreur, parce qu'un contact qui n'existe
pas n'est pas une panne : l'utilisateur doit voir « Ce contact n'existe pas », pas « Réessayer ». Je vérifie
`reponse.ok` parce que `fetch` ne lève **pas** d'erreur quand le serveur répond 500 : sans cette vérification,
j'afficherais une page vide.

**Si je l'enlève :** la page de détail ne peut plus rien afficher. Si j'enlève seulement le test du 404,
une adresse inconnue afficherait « Erreur, réessayer » au lieu de « introuvable ».

**Mes questions :** pourquoi `reponse.json()` renvoie aussi une promesse ? Réponse du coach : le corps de la
réponse arrive par morceaux, il faut attendre qu'il soit complet avant de le transformer en objet.

---

## 1. Routage et navigation

<!-- Les pages, App (les routes), la mise en page commune (Outlet), la navigation (NavLink),
     la page de détail (useParams), la page 404, le filtre dans l'adresse (useSearchParams). -->

### NomDuComposant — src/…

**Rôle :**

**Paramètres :**

**Ce qu'elle renvoie :**

**Pourquoi ce choix :**

**Si je l'enlève :**

**Mes questions :**

## 2. API et effets

<!-- Chaque fonction de src/api.js et chaque composant qui charge des données dans un useEffect
     (chargement, erreur, réessayer, dépendances, nettoyage). -->

## 3. Formulaires et envoi

<!-- Chaque formulaire (création, modification), le gestionnaire unique, la fonction valider…,
     l'état d'envoi, les requêtes POST, PATCH ou PUT, DELETE. -->

## 4. État partagé

<!-- Le contexte (createContext), le fournisseur, le hook personnalisé, et les composants qui le lisent. -->

## 5. Autres composants et fonctions

<!-- Tout le reste : composants d'affichage, fonctions de donnees.js… Une fiche chacun. -->
