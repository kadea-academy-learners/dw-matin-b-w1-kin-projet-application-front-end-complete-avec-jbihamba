'use strict';

const { check } = require('./rules');

/**
 * Barème du module 8 (BAREME.md) : 4 notions, chacune notée sur 6 =
 *   2 points « intégrée et fonctionnelle » (calculés ici, à partir des vérifications)
 * + 4 points « expliquée » (attribués par le coach à partir d'EXPLICATIONS.md et de la défense).
 *
 * Pour chaque notion, trois familles de vérifications :
 *  - indispensables : une seule manque → 0 (Débutant) ;
 *  - essentielles   : une seule manque → 1 au plus (En développement) ;
 *  - secondaires    : une manque → 1,5 (Satisfaisant), deux ou plus → 1 ; aucune → 2 (Avancé).
 * Puis les plafonds du barème sur l'application entière.
 */

const NIVEAUX = { 2: 'Avancé', 1.5: 'Compétent : Satisfaisant', 1: 'En développement : À améliorer', 0: 'Débutant : Insuffisant' };

const ok2xx = (c) => c.status >= 200 && c.status < 300;
const known = (c) => c && c.ok !== null && c.ok !== undefined;

// Faits tirés de l'analyse du code (src/).
const faits = (r) => {
  const js = r.js;
  const files = js.files;
  const get = (f) => js.byFile.get(f);
  const main = get('src/main.jsx');
  const api = get('src/api.js');
  const all = (key) => files.flatMap((f) => (Array.isArray(f[key]) ? f[key].map((x) => (typeof x === 'object' ? { ...x, file: f.file } : { value: x, file: f.file })) : []));
  const hook = (name) => files.reduce((n, f) => n + (f.hooks[name] || 0), 0);
  const uses = (name) => files.some((f) => f.jsxNames.has(name));
  const routes = all('routes');
  const contexteFiles = files.filter((f) => f.file.startsWith('src/contexte/'));
  const contexteComponents = contexteFiles.flatMap((f) => f.components.map((c) => c.name));
  const customHooks = all('customHooks');
  // Fichiers (hors définition) qui appellent le hook personnalisé : le contexte sert sur plusieurs pages.
  const hookUsers = customHooks.length === 0 ? [] : files.filter((f) => customHooks.some((h) => h.file !== f.file && (f.hooks[h.name] || 0) > 0)).map((f) => f.file);
  const effects = all('effects');
  const autresQueApi = files.filter((f) => f.file !== 'src/api.js');
  return {
    routerInMain: Boolean(main && (main.jsxNames.has('BrowserRouter') || main.jsxNames.has('HashRouter'))),
    routerAnywhere: files.some((f) => f.routerElement),
    routerDom: files.filter((f) => f.routerDom).map((f) => f.file),
    routes,
    paths: routes.map((x) => x.fullPath).filter((p) => typeof p === 'string'),
    outlet: uses('Outlet'),
    parentRoute: routes.some((x) => x.hasChildren),
    navLink: uses('NavLink'),
    paramRoute: routes.some((x) => typeof x.fullPath === 'string' && x.fullPath.includes(':')),
    route404: routes.some((x) => x.path === '*'),
    useParams: hook('useParams'),
    useSearchParams: hook('useSearchParams'),
    useNavigate: hook('useNavigate') + (uses('Navigate') ? 1 : 0),
    internalHrefs: all('internalHrefs'),
    apiFile: Boolean(api),
    urlConst: Boolean(api && api.topLevelUrlConst.length > 0),
    urlsOutside: autresQueApi.flatMap((f) => f.urls.map((u) => `${f.file}:${u.line}`)),
    fetchOutside: autresQueApi.flatMap((f) => f.fetchCalls.map((c) => `${f.file}:${c.line}`)),
    okChecks: api ? api.okChecks : 0,
    fetchInApi: api ? api.fetchCalls.length : 0,
    effectsFetching: effects.filter((e) => e.fetches),
    effectsNoDeps: effects.filter((e) => e.fetches && e.deps === null),
    detailEffect: effects.some((e) => e.fetches && e.cleanup && Array.isArray(e.deps) && e.deps.some((d) => /(^|\W)(id|\w+Id)(\W|$)/.test(d))),
    cleanup: effects.some((e) => e.fetches && e.cleanup),
    onSubmit: js.onSubmit,
    preventDefault: js.preventDefault,
    validators: all('validators'),
    byNameHandler: files.reduce((n, f) => n + f.byNameHandler, 0),
    disabledExpr: files.reduce((n, f) => n + f.disabledExpr, 0),
    uncontrolled: js.uncontrolled,
    methods: new Set(files.flatMap((f) => [...f.methods])),
    createContext: files.reduce((n, f) => n + f.createContext, 0),
    contexteComponents,
    providerInRouter: Boolean(main && main.insideRouter.some((n) => contexteComponents.includes(n) || /(Provider|Fournisseur)$/.test(n))),
    providerOutside: Boolean(main && main.jsxNames.has('BrowserRouter') && !main.insideRouter.some((n) => contexteComponents.includes(n) || /(Provider|Fournisseur)$/.test(n)) && [...main.jsxNames].some((n) => contexteComponents.includes(n) || /(Provider|Fournisseur)$/.test(n))),
    customHooks,
    hookUsers,
  };
};

// Niveau d'une notion à partir de ses trois familles de vérifications.
const niveau = (indispensables, essentielles, secondaires) => {
  const rates = (list) => list.filter((c) => c.ok === false);
  if (rates(indispensables).length > 0) return 0;
  if (rates(essentielles).length > 0) return 1;
  const n = rates(secondaires).length;
  if (n === 0) return 2;
  return n === 1 ? 1.5 : 1;
};

const scoreRubric = (r) => {
  const f = faits(r);
  r.faits = f;
  const calls = r.features.flatMap((x) => x.apiCalls || []);
  const envoye = (methods) => calls.some((c) => methods.includes(c.method) && ok2xx(c));
  const okFeatures = r.features.filter((x) => x.statut === 'ok').length;
  const ux = r.ux;
  const rout = r.routage.checks;
  const charg = r.chargement.checks;
  const env = r.envoi.checks;
  const premier = r.persistance.premier;
  const reload = r.persistance.reload;
  const browserOk = !r.blocked;

  const notions = [];

  // --- 1. Routage et navigation ------------------------------------------------------------------
  {
    const indispensables = [
      check('Routeur', f.routerAnywhere && f.routes.length >= 2, 'Pas de routeur : `BrowserRouter` dans `main.jsx` et des `<Route>` dans `App.jsx`.'),
    ];
    const essentielles = [
      check('Au moins 4 pages', r.files.pages.length >= 4 && f.paths.length >= 4, `${r.files.pages.length} page(s) dans \`src/pages/\` et ${f.paths.length} route(s) : au moins 4 attendues.`),
      check('Mise en page commune', f.outlet && f.parentRoute, 'Pas de route parente avec `<Outlet />` : l\'en-tête, la navigation et le pied de page doivent être communs à toutes les pages.'),
      check('Page de détail par paramètre', f.paramRoute && f.useParams > 0, 'Pas de route avec paramètre (`/contacts/:id`) lue avec `useParams`.'),
      check('Liens sans rechargement', f.internalHrefs.length === 0 && rout.sansRechargement.ok !== false, f.internalHrefs.length > 0 ? `\`<a href>\` interne(s) qui rechargent la page : ${f.internalHrefs.slice(0, 3).map((h) => `${h.file}:${h.line}`).join(', ')}. Utilise \`<Link>\` ou \`<NavLink>\`.` : rout.sansRechargement.hint),
      rout.directes,
    ];
    const secondaires = [
      check('BrowserRouter dans main.jsx', f.routerInMain, '`BrowserRouter` doit entourer `<App />` dans `src/main.jsx`.'),
      check('Imports depuis react-router', f.routerDom.length === 0, `Importé depuis \`react-router-dom\` (${f.routerDom.join(', ')}) : au module 8, tout vient de \`react-router\`.`),
      check('Lien actif (NavLink)', f.navLink && rout.lienActif.ok !== false, f.navLink ? rout.lienActif.hint : 'La navigation n\'utilise pas `NavLink`.'),
      check('Page 404', f.route404 && rout.page404.ok !== false, f.route404 ? rout.page404.hint : 'Pas de route `path="*"` pour la page 404.'),
      check('Détail « introuvable »', rout.introuvable.ok !== false, rout.introuvable.hint),
      check('Filtre ou recherche dans l\'adresse', f.useSearchParams > 0 && rout.rechercheAdresse.ok !== false, f.useSearchParams === 0 ? 'Aucun `useSearchParams` : garde au moins un filtre ou la recherche dans l\'adresse (`/?q=…`).' : rout.rechercheAdresse.hint),
      check('useNavigate après une action', f.useNavigate > 0, 'Aucun `useNavigate` : ramène l\'utilisateur après une création, une suppression ou avec un bouton « Retour ».'),
    ];
    notions.push({ id: 'routage', name: '1. Routage et navigation', indispensables, essentielles, secondaires });
  }

  // --- 2. API et effets ------------------------------------------------------------------------------
  {
    const gets = premier.find((c) => /API/.test(c.label));
    const indispensables = [
      check('src/api.js', f.apiFile, '`src/api.js` est introuvable : toutes les requêtes vivent dans ce fichier.'),
      check('Données lues sur l\'API', r.api.ok && gets && gets.ok, !r.api.ok ? `L'API ne démarre pas (${r.api.error || 'json-server'}) : vérifie \`db.json\` et \`URL_API\`.` : gets ? gets.hint : 'Aucune requête vers l\'API au premier lancement.'),
      check('Pas de données dans localStorage', (r.persistance.donneesLocales || []).length === 0, `Des listes de données sont encore gardées dans localStorage (${(r.persistance.donneesLocales || []).join(', ')}) : au module 8, elles viennent de l'API (une préférence, comme le thème, reste permise).`),
    ];
    const essentielles = [
      check('Lectures dans un useEffect', f.effectsFetching.length > 0, 'Aucun `useEffect` n\'appelle les fonctions de `api.js` : chaque lecture se fait dans un effet.'),
      check('Effets avec dépendances', f.effectsNoDeps.length === 0, `\`useEffect\` sans tableau de dépendances (${f.effectsNoDeps.slice(0, 3).map((e) => `${e.file}:${e.line}`).join(', ')}) : la requête repart à chaque rendu.`),
      charg.boucle,
      check('Erreurs gérées', charg.erreur.ok !== false, charg.erreur.hint),
      check('Création conservée après F5', reload.every((c) => c.ok !== false), (reload.find((c) => c.ok === false) || {}).hint),
      ...db(r),
    ];
    const secondaires = [
      check('Adresse seulement dans api.js', f.urlConst && f.urlsOutside.length === 0 && f.fetchOutside.length === 0, !f.urlConst ? '`export const URL_API = \'http://localhost:3000\';` manque dans `src/api.js`.' : `Adresse ou \`fetch\` hors de \`api.js\` : ${[...f.urlsOutside, ...f.fetchOutside].slice(0, 3).join(', ')}.`),
      check('reponse.ok vérifié', f.okChecks > 0, '`reponse.ok` n\'est jamais vérifié dans `api.js` : `fetch` ne lève pas d\'erreur pour un 404 ou un 500.'),
      check('Chargement visible', charg.chargement.ok !== false, charg.chargement.hint),
      check('Réessayer sans recharger', charg.reessayer.ok !== false, charg.reessayer.hint),
      check('Détail : [id] et nettoyage', f.detailEffect, f.cleanup ? 'L\'effet de la page de détail ne dépend pas de l\'`id` (`[id]`) : il ne se relance pas quand l\'adresse change.' : 'Aucun effet de lecture n\'a de fonction de nettoyage (`return () => { annule = true; }` ou `AbortController`).'),
    ];
    notions.push({ id: 'api', name: '2. API et effets', indispensables, essentielles, secondaires });
  }

  // --- 3. Formulaires et envoi -------------------------------------------------------------------
  {
    const refus = ux.erreur.filter(known);
    const indispensables = [
      check('Formulaire qui crée', f.onSubmit > 0 && envoye(['POST']), f.onSubmit === 0 ? 'Aucun `<form onSubmit>`.' : 'Aucune création n\'a envoyé de `POST` réussi à l\'API pendant les scénarios.'),
    ];
    const essentielles = [
      check('preventDefault', f.preventDefault > 0, '`event.preventDefault()` est absent : le formulaire recharge la page.'),
      check('Fonction de validation valider…', f.validators.length > 0, 'Aucune fonction `valider…` (ex. `validerContact(valeurs)`) qui renvoie un objet d\'erreurs.'),
      check('Saisie invalide refusée avec un message', refus.length > 0 && refus.some((c) => c.ok), refus.length === 0 ? 'Aucun scénario n\'a pu tester une saisie invalide.' : 'Une saisie invalide est refusée sans message `[data-test="erreur"]` sous le champ.'),
      check('Injection HTML', r.injection.check.ok !== false, r.injection.check.hint),
    ];
    const secondaires = [
      check('Un objet d\'état, un gestionnaire [name]', f.byNameHandler > 0 && f.uncontrolled.length === 0, f.byNameHandler === 0 ? 'Pas de gestionnaire unique `[event.target.name]: event.target.value`.' : `Champ(s) non contrôlé(s) : ${f.uncontrolled.slice(0, 3).map((x) => `${x.file}:${x.line}`).join(', ')}.`),
      check('Modification envoyée (PATCH ou PUT)', envoye(['PATCH', 'PUT']), 'Aucune modification n\'a envoyé de `PATCH` ou de `PUT` réussi à l\'API pendant les scénarios.'),
      check('Suppression envoyée (DELETE)', envoye(['DELETE']), 'Aucune suppression n\'a envoyé de `DELETE` réussi à l\'API pendant les scénarios.'),
      check('Bouton désactivé pendant l\'envoi', env.desactive.ok !== false, env.desactive.hint),
      check('Message d\'échec, champs conservés', env.echec.ok !== false, env.echec.hint),
    ];
    notions.push({ id: 'formulaires', name: '3. Formulaires et envoi', indispensables, essentielles, secondaires });
  }

  // --- 4. État partagé et architecture ---------------------------------------------------------
  {
    const js = r.js;
    const indispensables = [check('Composants découpés', js.componentFiles.length >= 3 && r.files.pages.length >= 2, 'Tout le code est dans quelques fichiers : un composant par fichier dans `src/components/` et `src/pages/`.')];
    const essentielles = [
      check('createContext', f.createContext > 0, 'Aucun `createContext` : partage au moins une information avec un contexte.'),
      check('Fournisseur dans BrowserRouter', f.providerInRouter, f.providerOutside ? 'Le fournisseur du contexte est en dehors de `BrowserRouter` dans `main.jsx` : place-le à l\'intérieur, autour de `<App />`.' : 'Le fournisseur du contexte n\'est pas placé dans `main.jsx`, à l\'intérieur de `BrowserRouter`.'),
      check('Hook personnalisé use…', f.customHooks.length > 0, 'Pas de hook personnalisé `use…()` qui lit le contexte avec `useContext`.'),
    ];
    const secondaires = [
      check('Contexte utilisé sur plusieurs fichiers', f.hookUsers.length >= 2, `Le hook du contexte n'est utilisé que dans ${f.hookUsers.length} fichier(s) : un contexte sert à des composants éloignés, sur plusieurs pages.`),
      check('Un composant par fichier', js.multiPerFile.length === 0 && js.nested.length === 0, js.nested.length > 0 ? `Composant déclaré dans un autre : ${js.nested.slice(0, 2).map((n) => `${n.name} (dans ${n.parent})`).join(', ')}.` : `Plusieurs composants dans : ${js.multiPerFile.slice(0, 3).join(', ')}.`),
      check('Composants de taille raisonnable', js.tooLong.length === 0, `Composant(s) de plus de 150 lignes : ${js.tooLong.slice(0, 3).map((c) => `${c.name} (${c.lines})`).join(', ')}.`),
      check('État jamais modifié directement', js.stateMutations.length === 0 && js.propsMutations.length === 0, `État ou props modifiés directement : ${[...js.stateMutations, ...js.propsMutations].slice(0, 2).map((m) => `${m.file}:${m.line} ${m.what}`).join(', ')}.`),
      check('Le DOM appartient à React', js.domManipulation.length === 0 && js.dangerous.length === 0 && js.indexKeys.length === 0, js.indexKeys.length > 0 ? `\`key\` instable (index ou hasard) : ${js.indexKeys.slice(0, 2).map((k) => `${k.file}:${k.line}`).join(', ')}.` : `Manipulation directe du DOM : ${[...js.domManipulation, ...js.dangerous].slice(0, 2).map((d) => `${d.file}:${d.line} ${d.what || 'dangerouslySetInnerHTML'}`).join(', ')}.`),
    ];
    notions.push({ id: 'contexte', name: '4. État partagé et architecture', indispensables, essentielles, secondaires });
  }

  // --- Plafonds sur l'application entière (BAREME.md) -------------------------------------------
  const build = r.build;
  const lance = Boolean(build.build && build.build.ok && build.devDir && browserOk);
  const plafonds = [];
  if (!lance) plafonds.push({ max: 0, raison: `le projet ne se lance pas ou \`npm run build\` échoue${r.blocked ? ` (${r.blocked})` : ''}` });
  if (okFeatures < 5) plafonds.push({ max: 1, raison: `${okFeatures} fonctionnalité(s) sur 10 fonctionnent (moins de 5)` });
  const raisons15 = [];
  if (okFeatures < 10) raisons15.push(`${okFeatures}/10 fonctionnalités`);
  if (r.consoleAll.length > 0) raisons15.push('erreurs ou avertissements dans la console');
  if (!build.lint || !build.lint.ok) raisons15.push('`npm run lint` en échec');
  if (r.git.count < 15 || r.git.days < 6) raisons15.push(`${r.git.count} commit(s) sur ${r.git.days} jour(s) depuis ${r.git.since}`);
  if (!r.readme.ok) raisons15.push('README incomplet');
  if (raisons15.length > 0) plafonds.push({ max: 1.5, raison: raisons15.join(', ') });
  const plafond = plafonds.reduce((m, p) => Math.min(m, p.max), 2);

  return notions.map((n) => {
    const all = [...n.indispensables, ...n.essentielles, ...n.secondaires].filter(Boolean);
    const brut = niveau(n.indispensables, n.essentielles, n.secondaires);
    const points = Math.min(brut, plafond);
    const failed = [
      ...n.indispensables.filter((c) => c.ok === false).map((c) => ({ ...c, poids: 'indispensable' })),
      ...n.essentielles.filter((c) => c && c.ok === false).map((c) => ({ ...c, poids: 'essentiel' })),
      ...n.secondaires.filter((c) => c.ok === false).map((c) => ({ ...c, poids: 'secondaire' })),
    ];
    return {
      id: n.id,
      name: n.name,
      points,
      brut,
      level: NIVEAUX[points],
      checks: all,
      passed: all.filter((c) => c.ok === true).length,
      total: all.filter((c) => c.ok !== null).length,
      failed,
      plafond: points < brut ? plafonds.filter((p) => p.max === points).map((p) => p.raison).join(' ; ') : null,
    };
  });
};

// Vérifications de db.json (contrat, section 4).
function db(r) {
  return r.db.checks;
}

const summarize = (rubric) => {
  const total = rubric.reduce((s, c) => s + c.points, 0);
  return { integration: total, sur: 8 };
};

module.exports = { scoreRubric, summarize, NIVEAUX };
