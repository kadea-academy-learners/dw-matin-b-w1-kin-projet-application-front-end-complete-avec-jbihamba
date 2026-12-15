'use strict';

const { openSession, Absent, cleanError } = require('./browser');
const { check, skip } = require('./rules');

const INEXISTANT = 'kadea-inexistant-404';
const PAGE_INCONNUE = '/kadea-adresse-inconnue';

// Session d'outil : les vérifications des scénarios utilisés en chemin ne comptent pas.
const tool = async (browser, baseUrl, env, options = {}) => {
  const s = await openSession(browser, baseUrl, { apiUrl: env.api && env.api.url, ...options });
  s.check = (label, ok) => Boolean(ok);
  s.ux = () => {};
  s.routes = env.paths;
  s.apiState = () => (env.api && env.api.snapshot ? env.api.snapshot() : null);
  return s;
};

const visible = async (s, name, ms = 3000) => {
  try {
    await s.page.locator(`[data-test="${name}"]`).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: ms });
    return true;
  } catch {
    return false;
  }
};

// Toutes les requêtes vers l'API passent par ce motif (localhost ou 127.0.0.1, port de URL_API).
const apiPattern = (api) => (url) => {
  try {
    const u = new URL(url);
    return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname) && u.port === String(api.port);
  } catch {
    return false;
  }
};

const fill = (path) => path.replace(/:[A-Za-z_]\w*\??/g, INEXISTANT).replace(/\/\*$/, '');

/**
 * Routage dans le navigateur : adresses tapées à la main, 404, détail inexistant, lien actif,
 * navigation sans rechargement, recherche dans l'adresse.
 */
const checkRoutage = async (browser, baseUrl, env) => {
  const r = { directes: [], erreursDirectes: [], checks: {} };
  const statiques = [...new Set(env.paths.filter((p) => p && !p.includes(':') && !p.includes('*')))];
  const parametrees = [...new Set(env.paths.filter((p) => p && p.includes(':')))];

  // 1. Chaque adresse ouverte directement (comme un F5 ou un lien partagé).
  const s = await tool(browser, baseUrl, env, { noGoto: true });
  try {
    for (const p of statiques.slice(0, 8)) {
      const avant = s.exceptions.length;
      await s.goto(p);
      const vide = await s.page.evaluate(() => (document.getElementById('root') || document.body).children.length === 0);
      const p404 = await s.isVisible(s.t('page-404'));
      const ok = s.exceptions.length === avant && !vide && !p404;
      r.directes.push({ path: p, ok });
      if (!ok) r.erreursDirectes.push(`${p}${s.exceptions.length > avant ? ` (exception : ${s.exceptions[s.exceptions.length - 1]})` : p404 ? ' (page 404 affichée)' : ' (page vide)'}`);
    }
    r.checks.directes =
      statiques.length === 0
        ? check('Adresses tapées à la main', false, 'Aucune route trouvée dans le code (`<Route path="…">`).')
        : check('Adresses tapées à la main', r.erreursDirectes.length === 0, `Ces adresses ne s'ouvrent pas directement : ${r.erreursDirectes.slice(0, 3).join(', ')}.`);

    // 2. Page 404.
    await s.goto(PAGE_INCONNUE);
    r.checks.page404 = check('Page 404', await visible(s, 'page-404', 1500), `L'adresse \`${PAGE_INCONNUE}\` n'affiche pas \`[data-test="page-404"]\` : ajoute une route \`path="*"\`.`);

    // 3. Détail d'un élément qui n'existe pas.
    if (parametrees.length === 0) {
      r.checks.introuvable = check('Détail inexistant', false, 'Aucune route avec paramètre (`/contacts/:id`) : la page de détail est obligatoire.');
    } else {
      let trouve = false;
      for (const p of parametrees.slice(0, 4)) {
        await s.goto(fill(p));
        if (await visible(s, 'introuvable', 2500)) {
          trouve = true;
          break;
        }
      }
      r.checks.introuvable = check('Détail inexistant', trouve, `\`${fill(parametrees[0])}\` n'affiche pas \`[data-test="introuvable"]\` : quand l'API répond 404, affiche un message clair.`);
    }

    // 4. Lien actif (NavLink → aria-current="page").
    await s.goto('/');
    const actif = await s.page.locator('nav a[aria-current="page"], a[aria-current="page"]').count();
    r.checks.lienActif = check('Lien actif', actif > 0, 'Aucun lien `aria-current="page"` sur la page d\'accueil : utilise `NavLink` dans la navigation.');

    // 5. Navigation sans rechargement : les liens internes changent l'adresse sans recharger la page.
    const liens = await s.page.$$eval('a[href^="/"]', (els) => [...new Set(els.filter((a) => a.getClientRects().length > 0).map((a) => a.getAttribute('href')))]);
    const depart = await s.location();
    const cibles = liens.filter((h) => h !== depart && !h.startsWith('//')).slice(0, 3);
    let changes = 0;
    s.loads = 0;
    for (const href of cibles) {
      await s.goto('/');
      s.loads = 0;
      const lien = s.page.locator(`a[href="${href}"]`).filter({ visible: true }).first();
      await lien.click({ timeout: 2000 }).catch(() => {});
      await s.settle();
      if ((await s.location()) !== '/' && s.loads === 0) changes += 1;
      s.loads = 0;
    }
    r.checks.sansRechargement =
      cibles.length === 0
        ? check('Navigation sans rechargement', false, 'Aucun lien interne (`<Link>` ou `<NavLink>`) visible sur la page d\'accueil.')
        : check('Navigation sans rechargement', changes === cibles.length, `${cibles.length - changes} lien(s) sur ${cibles.length} rechargent la page ou ne changent pas d'adresse : utilise \`<Link>\` ou \`<NavLink>\`, jamais \`<a href>\`.`);

    // 6. Recherche dans l'adresse (useSearchParams).
    await s.goto('/');
    const recherche = s.vis(s.t('recherche'));
    if ((await recherche.count()) > 0) {
      await recherche.first().fill('mbote');
      await s.settle(300);
      const loc = await s.location();
      r.checks.rechercheAdresse = check('Recherche dans l\'adresse', /\?.*=/.test(loc), `Saisir dans \`recherche\` ne change pas l'adresse (\`${loc}\`) : garde le texte dans l'adresse avec \`useSearchParams\` (\`/?q=mbote\`).`);
    } else r.checks.rechercheAdresse = skip('Recherche dans l\'adresse', '`recherche` absent de la page d\'accueil : vérifié dans le code (`useSearchParams`).');
  } catch (e) {
    r.erreur = e instanceof Absent ? e.message : cleanError(e);
  }
  r.exceptions = [...new Set(s.exceptions)];
  r.consoleErrors = [...new Set(s.consoleErrors)];
  r.consoleWarnings = [...new Set(s.consoleWarnings)];
  await s.close();
  return r;
};

/**
 * Chargement et erreurs : réseau ralenti (chargement visible), API coupée (erreur-chargement, puis
 * reessayer relance la requête sans recharger la page), et aucune boucle de requêtes.
 */
const checkChargement = async (browser, baseUrl, env, sujet) => {
  const r = { checks: {} };
  if (!env.api || !env.api.ok) {
    const raison = `API indisponible : ${(env.api && env.api.error) || 'json-server ne démarre pas'}.`;
    r.checks = { chargement: skip('Chargement', raison), erreur: skip('Erreur de chargement', raison), reessayer: skip('Réessayer', raison), boucle: skip('Boucle', raison) };
    return r;
  }
  const estApi = apiPattern(env.api);

  // 1. Réseau ralenti : l'indicateur de chargement est visible avant la réponse.
  await env.api.reset();
  const lent = await tool(browser, baseUrl, env, { noGoto: true });
  try {
    await lent.page.route(estApi, async (route) => {
      await new Promise((res) => setTimeout(res, 1500));
      await route.continue().catch(() => {});
    });
    await lent.page.goto(lent.url('/'), { waitUntil: 'domcontentloaded' });
    const vu = await visible(lent, 'chargement', 1400);
    const role = vu ? await lent.page.locator('[data-test="chargement"]').filter({ visible: true }).first().getAttribute('role') : null;
    r.checks.chargement = check('Chargement', vu, 'Réseau ralenti : `[data-test="chargement"]` n\'apparaît pas pendant que la requête attend.');
    r.checks.chargementRole = check('Chargement annoncé', vu && role === 'status', '`[data-test="chargement"]` doit avoir `role="status"` pour être annoncé aux lecteurs d\'écran.');
  } catch (e) {
    r.checks.chargement = check('Chargement', false, cleanError(e));
  }
  await lent.close();

  // 2. API coupée, puis rétablie : « Réessayer » relance la requête sans recharger la page.
  const coupe = await tool(browser, baseUrl, env, { noGoto: true });
  try {
    await coupe.page.route(estApi, (route) => route.abort('connectionrefused'));
    await coupe.page.goto(coupe.url('/'), { waitUntil: 'load' });
    const erreur = await visible(coupe, 'erreur-chargement', 4000);
    r.checks.erreur = check('Erreur de chargement', erreur, 'API coupée : `[data-test="erreur-chargement"]` n\'apparaît pas (gère l\'erreur avec `catch` et un état `erreur`).');
    const bouton = coupe.page.locator('[data-test="erreur-chargement"] [data-test="reessayer"]').filter({ visible: true });
    if (!erreur || (await bouton.count()) === 0) {
      r.checks.reessayer = check('Réessayer', false, erreur ? '`[data-test="reessayer"]` est absent du bloc `erreur-chargement`.' : 'Pas de message d\'erreur, donc pas de bouton « Réessayer ».');
    } else {
      await coupe.page.unroute(estApi);
      coupe.loads = 0;
      await bouton.first().click();
      await coupe.settle(500);
      const items = await coupe.count(coupe.t(sujet.demo.item));
      const parti = !(await coupe.isVisible(coupe.t('erreur-chargement')));
      r.checks.reessayer = check(
        'Réessayer',
        parti && items > 0 && coupe.loads === 0,
        coupe.loads > 0 ? '« Réessayer » recharge toute la page : relance seulement la requête (un état qui change dans les dépendances du `useEffect`).' : `Après « Réessayer » avec l'API rétablie, ${parti ? `aucun \`${sujet.demo.item}\` n'est affiché` : 'le message d\'erreur reste affiché'}.`,
      );
    }
  } catch (e) {
    r.checks.erreur = r.checks.erreur || check('Erreur de chargement', false, cleanError(e));
    r.checks.reessayer = r.checks.reessayer || check('Réessayer', false, cleanError(e));
  }
  r.exceptions = [...new Set(coupe.exceptions)];
  await coupe.close();

  // 3. Aucune boucle de requêtes : une fois la page chargée, plus aucune requête en 2,5 s.
  await env.api.reset();
  const calme = await tool(browser, baseUrl, env);
  try {
    const avant = calme.apiCalls.length;
    await calme.page.waitForTimeout(2500);
    const pendant = calme.apiCalls.length - avant;
    r.requetesAuChargement = avant;
    r.checks.boucle = check('Aucune boucle de requêtes', pendant <= 2, `${pendant} requête(s) vers l'API en 2,5 s sans aucune action : un \`useEffect\` relance sa requête en boucle (dépendances ?).`);
  } catch (e) {
    r.checks.boucle = check('Aucune boucle de requêtes', false, cleanError(e));
  }
  await calme.close();
  return r;
};

/**
 * État d'envoi : pendant la requête, le bouton d'envoi est désactivé ; si l'envoi échoue,
 * erreur-envoi s'affiche, les champs gardent leur valeur et aucun élément n'est ajouté.
 */
const checkEnvoi = async (browser, baseUrl, env, sujet) => {
  const r = { checks: {} };
  if (!env.api || !env.api.ok || !sujet.envoi) {
    const raison = !sujet.envoi ? 'Sujet sans formulaire de création connu.' : `API indisponible : ${(env.api && env.api.error) || 'json-server ne démarre pas'}.`;
    r.checks = { desactive: skip('Bouton désactivé pendant l\'envoi', raison), echec: skip('Échec d\'envoi', raison) };
    return r;
  }
  await env.api.reset();
  const s = await tool(browser, baseUrl, env);
  try {
    const form = await sujet.envoi.ouvrir(s);
    const valeurs = sujet.envoi.valeurs();
    const avant = await s.ids(sujet.envoi.type);
    await s.fill(form, valeurs);
    const estApi = apiPattern(env.api);
    await s.page.route(
      (url) => estApi(url),
      async (route) => {
        if (['POST', 'PUT', 'PATCH'].includes(route.request().method())) {
          await new Promise((res) => setTimeout(res, 1200));
          await route.abort('connectionrefused').catch(() => {});
        } else await route.continue().catch(() => {});
      },
    );
    const bouton = form.locator('button[type="submit"], input[type="submit"], button:not([type])').filter({ visible: true }).first();
    if ((await bouton.count()) === 0) throw new Absent('Bouton d\'envoi (`type="submit"`) introuvable dans le formulaire.');
    await bouton.click();
    await s.page.waitForTimeout(400);
    const desactive = await bouton.isDisabled().catch(() => false);
    r.checks.desactive = check('Bouton désactivé pendant l\'envoi', desactive, 'Pendant la requête, le bouton d\'envoi n\'est pas `disabled` : un état `envoi` évite les doubles envois.');
    await s.page.waitForTimeout(1300);
    await s.settle(200);
    const message = await s.isVisible(s.t('erreur-envoi'));
    const gardes = [];
    for (const [name, value] of Object.entries(valeurs)) {
      const champ = s.page.locator(`[data-test] [name="${name}"], form [name="${name}"]`).filter({ visible: true }).first();
      if ((await champ.count()) > 0) gardes.push((await champ.inputValue().catch(() => '')) === String(value));
    }
    const ajoute = (await s.ids(sujet.envoi.type)).filter((id) => !avant.includes(id)).length > 0;
    r.checks.echec = check(
      'Échec d\'envoi',
      message && gardes.length > 0 && gardes.every(Boolean) && !ajoute,
      !message ? 'Quand l\'API ne répond pas, aucun message `[data-test="erreur-envoi"]` n\'est affiché.' : ajoute ? 'L\'élément apparaît alors que l\'API a refusé l\'envoi : mets l\'interface à jour APRÈS la réponse du serveur.' : 'Après un échec d\'envoi, les champs du formulaire ont été vidés : garde les valeurs pour que l\'utilisateur puisse réessayer.',
    );
  } catch (e) {
    const hint = e instanceof Absent ? e.message : cleanError(e);
    r.checks.desactive = r.checks.desactive || check('Bouton désactivé pendant l\'envoi', false, `Test impossible : ${hint}`);
    r.checks.echec = r.checks.echec || check('Échec d\'envoi', false, `Test impossible : ${hint}`);
  }
  await s.close();
  return r;
};

module.exports = { checkRoutage, checkChargement, checkEnvoi, INEXISTANT };
