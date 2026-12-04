# Barème — Projet de fin de module 8 (24 points)

Chacune des **4 notions du module** est notée sur 6 : **2 points « intégrée et fonctionnelle »** et
**4 points « expliquée »**. Les explications pèsent donc les deux tiers de la note.

- Note sur 20 = total sur 24 × 5 ÷ 6.
- **Compétence validée à 16/24, avec au moins 3/4 d'explication sur chacune des 4 notions.**

## Intégrée et fonctionnelle (2 points par notion)

| Notion | Avancé (2) | Compétent : Satisfaisant (1,5) | En développement : À améliorer (1) | Débutant : Insuffisant (0) |
|---|---|---|---|---|
| **1. Routage et navigation** | Au moins 4 pages avec une mise en page commune (`Outlet`) et `NavLink` ; une page de détail par paramètre avec un message « introuvable » ; une page 404 ; un filtre ou une recherche dans l'adresse ; `useNavigate` après une action ; aucune page ne recharge l'application. | Routage complet, mais un élément manque : pas de filtre dans l'adresse, pas de cas « introuvable », ou lien actif absent. | Quelques routes, mais pas de mise en page commune, des `<a href>` qui rechargent la page, ou pas de page de détail par paramètre. | Pas de routeur, ou une seule page. |
| **2. API et effets** | Toutes les données viennent de json-server à travers `src/api.js` ; chaque lecture dans un `useEffect` avec chargement, erreur et « Réessayer » ; `reponse.ok` vérifié ; le détail dépend de `[id]` avec nettoyage ; aucune boucle de requêtes. | API utilisée partout, mais un écart : un état (chargement ou erreur) absent sur une page, adresses répétées hors de `api.js`, ou nettoyage manquant. | API utilisée pour une partie seulement, ou effets mal écrits (boucle de requêtes, `useEffect` sans dépendances, erreurs non gérées). | Données toujours dans `localStorage` ou dans le code, aucune requête. |
| **3. Formulaires et envoi** | Formulaires de création et de modification avec un objet d'état et un gestionnaire unique ; validation avec un message sous chaque champ ; `POST`, `PATCH` ou `PUT`, `DELETE` envoyés à l'API ; état d'envoi (bouton désactivé, message d'échec) ; l'interface suit la réponse du serveur. | Tout fonctionne, mais un élément faible : validation incomplète, pas d'état d'envoi, ou une des trois opérations non envoyée à l'API. | Formulaires contrôlés sans validation, ou l'API ne reçoit que les créations ; erreurs d'envoi ignorées. | Pas de formulaire fonctionnel, ou modifications seulement en mémoire. |
| **4. État partagé et architecture** | Au moins un contexte avec un fournisseur et un hook personnalisé, utilisé sur plusieurs pages ; plus de props transmises sans être utilisées ; état minimal placé au bon niveau ; composants et pages bien découpés, un fichier chacun. | Contexte présent et utile, mais un écart : hook absent, contexte utilisé pour une donnée locale, ou un composant trop gros. | Contexte absent ou mal placé (en dehors du routeur, lu en dehors du fournisseur), props transmises sur plusieurs niveaux. | Tout le code dans quelques composants géants, aucune organisation de l'état. |

### Plafonds sur l'intégration

L'application entière compte aussi :

- le projet ne se lance pas ou `npm run build` échoue → **0** à chaque note d'intégration ;
- moins de 5 des 10 fonctionnalités de la fiche marchent → **1** au plus ;
- moins de 10 fonctionnalités, erreurs dans la console, `npm run lint` en échec, moins de 15 commits sur 6 jours
  depuis `fin-module-7`, ou README incomplet → **1,5** au plus.

## Expliquée (4 points par notion)

Évaluée sur `EXPLICATIONS.md`, puis **confirmée ou corrigée à la défense** (15 minutes : explication de lignes
choisies par le coach, puis une modification en direct sans IA). Si la défense contredit ce qui est écrit, c'est
la défense qui compte.

| Niveau | Ce que le coach constate |
|---|---|
| **Avancé (4)** | Chaque fonction et chaque composant de la notion a sa fiche complète (rôle, paramètres ou leur absence, retour, pourquoi ce choix, ce qui casse si on l'enlève), juste et écrite avec tes mots. À la défense, tu expliques n'importe quelle ligne choisie et tu modifies ton code seul. |
| **Compétent : Satisfaisant (3)** | Les fiches sont présentes et justes, mais quelques « pourquoi » manquent. À la défense, tu expliques l'essentiel avec de petites hésitations et tu modifies ton code avec un indice. |
| **En développement : À améliorer (1)** | Les fiches décrivent ce que fait le code sans expliquer pourquoi, ou il en manque. Ou bien tu ne sais pas redire à la défense ce qui est écrit. |
| **Débutant : Insuffisant (0)** | Aucune fiche pour cette notion, ou tu ne sais pas expliquer ton propre code à la défense. |

### Explications attendues par notion

| Notion | Ce que tes fiches et ta défense doivent expliquer |
|---|---|
| Routage | pourquoi `BrowserRouter` est dans `main.jsx` ; le rôle de la route parente et d'`Outlet` ; comment `useParams` récupère l'`id` ; pourquoi `NavLink` et pas `<a href>` ; pourquoi le filtre est dans l'adresse (`useSearchParams`) ; à quoi sert la route `*` |
| API et effets | pourquoi toutes les requêtes sont dans `api.js` ; pourquoi vérifier `reponse.ok` ; pourquoi la lecture est dans un `useEffect` ; ce que change le tableau de dépendances (`[]`, `[id]`) ; à quoi sert la fonction de nettoyage ; pourquoi trois états |
| Formulaires et envoi | pourquoi un seul objet d'état ; comment `[name]: value` met à jour le bon champ ; ce que reçoit et renvoie la fonction de validation ; pourquoi `preventDefault()` ; pourquoi le bouton est désactivé pendant l'envoi ; ce que contiennent `method`, `headers` et `body` ; pourquoi l'interface attend la réponse du serveur |
| État partagé | pourquoi cette information mérite un contexte ; le rôle de `createContext`, du fournisseur et du hook personnalisé ; pourquoi le fournisseur est dans `BrowserRouter` ; quel état reste local et pourquoi |

## Exemples

| Situation | Total | Sur 20 | Décision |
|---|:-:|:-:|---|
| Tout intégré, tout expliqué au niveau avancé | 24 | 20 | Validée |
| Intégration avancée, explications satisfaisantes partout | 20 | 16,7 | Validée |
| Intégration satisfaisante, explications satisfaisantes partout | 18 | 15 | Validée |
| Application parfaite, explications « en développement » partout | 12 | 10 | **Non validée** |
| 20/24, mais une notion expliquée à 1/4 | 20 | 16,7 | **Non validée** (explication sous 3/4) |
