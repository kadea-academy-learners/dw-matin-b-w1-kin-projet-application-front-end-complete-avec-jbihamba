'use strict';

const { openSession, Absent, cleanError } = require('./browser');
const { retourListe } = require('../sujets/_outils');
const { check, skip } = require('./rules');

const PAYLOAD = '<img src=x onerror="window.__xss=1"><b data-xss>gras</b>';

// Session hors scénario : les vérifications intermédiaires des outils ne sont pas comptées.
const openTool = async (browser, baseUrl, options = {}) => {
  const s = await openSession(browser, baseUrl, options);
  s.check = (label, ok) => Boolean(ok);
  s.ux = () => {};
  s.routes = options.routes || [];
  s.apiState = () => (options.api && options.api.snapshot ? options.api.snapshot() : null);
  return s;
};

/**
 * Module 8 : les données viennent de l'API.
 *  1. premier lancement : les données de démonstration de db.json s'affichent, lues par une requête GET ;
 *  2. rechargement : une donnée créée dans l'interface est toujours là après F5 (elle a été envoyée à l'API) ;
 *  3. localStorage ne contient plus les données (une préférence, comme le thème, reste permise).
 * sujet.demo : { item, min } ; sujet.persistance : { agir(ctx), verifier(ctx, memo) }.
 */
const checkPersistance = async (browser, baseUrl, sujet, options = {}) => {
  const s = await openTool(browser, baseUrl, options);
  const result = { premier: [], reload: [], exceptions: [], storageKeys: [] };
  try {
    const items = await s.count(s.t(sujet.demo.item));
    const gets = s.apiCalls.filter((c) => c.method === 'GET' && c.status >= 200 && c.status < 300);
    result.premier.push(check('Lecture sur l\'API', gets.length > 0, `Au premier lancement, aucune requête GET réussie vers l'API (\`${options.apiUrl || 'URL_API'}\`) : charge les données dans un \`useEffect\` avec les fonctions de \`api.js\`.`));
    result.premier.push(
      check('Données de démonstration', items >= sujet.demo.min, `Au premier lancement, ${items} \`[data-test="${sujet.demo.item}"]\` affiché(s) : au moins ${sujet.demo.min} attendu(s), lus dans \`db.json\`.`),
    );
    const memo = await sujet.persistance.agir(s);
    const writes = s.apiCalls.filter((c) => ['POST', 'PUT', 'PATCH'].includes(c.method) && c.status >= 200 && c.status < 300);
    await s.page.evaluate(() => localStorage.clear()).catch(() => {});
    await s.reload();
    // Module 8 : après F5 sur une page de détail, la liste est sur une autre page.
    await retourListe(s, sujet.demo.item);
    const after = await sujet.persistance.verifier(s, memo);
    result.reload.push(
      check(
        'La donnée créée vient de l\'API après F5',
        after.ok && writes.length > 0,
        writes.length === 0 ? 'La création n\'a envoyé aucune requête POST, PUT ou PATCH à l\'API : la donnée n\'existe que dans l\'état React.' : after.hint,
      ),
    );
    // Données encore gardées dans localStorage : une valeur qui contient une liste d'objets avec un id.
    const stockage = await s.page
      .evaluate(() =>
        Object.keys(localStorage).map((k) => {
          let liste = false;
          try {
            const v = JSON.parse(localStorage.getItem(k));
            const tableaux = Array.isArray(v) ? [v] : v && typeof v === 'object' ? Object.values(v).filter(Array.isArray) : [];
            liste = tableaux.some((t) => t.filter((o) => o && typeof o === 'object' && 'id' in o).length >= 2);
          } catch {
            liste = false;
          }
          return { k, liste };
        }),
      )
      .catch(() => []);
    result.storageKeys = stockage.map((x) => x.k);
    result.donneesLocales = stockage.filter((x) => x.liste).map((x) => x.k);
  } catch (e) {
    result.reload.push(check('La donnée créée vient de l\'API après F5', false, e instanceof Absent ? `Test de rechargement impossible : ${e.message}` : cleanError(e)));
  }
  result.exceptions = [...new Set(s.exceptions)];
  result.consoleErrors = [...new Set(s.consoleErrors)];
  result.consoleWarnings = [...new Set(s.consoleWarnings)];
  if (result.exceptions.length > 0) result.premier.push(check('Premier lancement sans erreur', false, `Erreur au premier lancement : ${result.exceptions[0]}`));
  await s.close();
  return result;
};

// Une saisie piégée ne doit jamais devenir une balise : textContent, pas innerHTML.
const checkInjection = async (browser, baseUrl, sujet, options = {}) => {
  const s = await openTool(browser, baseUrl, options);
  let res;
  try {
    await sujet.injection(s, PAYLOAD);
    await s.settle(300);
    const facts = await s.page.evaluate(() => ({
      executed: window.__xss === 1,
      nodes: document.querySelectorAll('[data-xss], img[src="x"]').length,
      shown: document.body.innerText.includes('data-xss'),
    }));
    res = {
      ok: !facts.executed && facts.nodes === 0,
      tested: facts.shown,
      check: check(
        'Injection HTML',
        !facts.executed && facts.nodes === 0,
        facts.executed ? 'Faille XSS : le code saisi a été exécuté. Affiche les saisies avec `textContent`, jamais `innerHTML`.' : 'Une saisie est devenue une balise HTML : utilise `textContent`, jamais `innerHTML` avec une donnée saisie.',
      ),
    };
  } catch (e) {
    res = { ok: null, tested: false, check: skip('Injection HTML', `Test d'injection impossible : ${e instanceof Absent ? e.message : cleanError(e)}`) };
  }
  await s.close();
  return res;
};

module.exports = { checkPersistance, checkInjection, PAYLOAD };
