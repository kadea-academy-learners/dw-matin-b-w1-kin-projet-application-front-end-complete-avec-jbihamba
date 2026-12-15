#!/usr/bin/env node
'use strict';

/**
 * Évaluation automatique — Projet de fin de module 8 (React Router, API json-server, formulaires, contexte).
 * Usage : node .github/evaluation/evaluate.js [dossierDuDepot] [fichierDeSortie]
 * Les captures sont écrites dans evaluation/captures/ à côté du fichier de sortie.
 *
 * La note automatique porte sur l'INTÉGRATION (2 points par notion, 8 sur 24). Les 16 points d'explication
 * sont attribués par le coach : l'évaluation mesure seulement la couverture d'EXPLICATIONS.md.
 */

const fs = require('node:fs');
const path = require('node:path');

const { loadProjet, checkFiles, SUJETS } = require('./lib/projet');
const { buildProject } = require('./lib/build');
const { analyzeProject } = require('./lib/static');
const { semantics } = require('./lib/html');
const { reactTree } = require('./lib/arbre');
const { testFiche } = require('./lib/fiche');
const { gitFacts, currentSha } = require('./lib/git');
const { checkReadme } = require('./lib/readme');
const { checkExplications } = require('./lib/explications');
const { startServer } = require('./lib/server');
const { startApi, checkDb } = require('./lib/api');
const { launch, openSession } = require('./lib/browser');
const { runFeature, STATUTS } = require('./lib/fonctionnalites');
const { checkResponsive } = require('./lib/responsive');
const { checkPersistance, checkInjection } = require('./lib/persistance');
const { checkRoutage, checkChargement, checkEnvoi } = require('./lib/routage');
const { scoreRubric, summarize } = require('./lib/rubric');
const { check, skip } = require('./lib/rules');
const { mdCell } = require('./lib/text');

const ROOT = path.resolve(process.argv[2] || process.cwd());
const OUTPUT = path.resolve(process.argv[3] || path.join(ROOT, 'evaluation.md'));
const CAPTURES = path.join(path.dirname(OUTPUT), 'evaluation', 'captures');

const loadSujet = (id) => (id ? require(`./sujets/${id}`) : null);

const emptyBrowserResults = (reason) => {
  const s = (label) => skip(label, reason);
  return {
    sem: { facts: {}, checks: [], labels: s('Labels') },
    tree: { react: false, components: [], strictMode: false, depth: 0 },
    responsive: [],
    persistance: { premier: [check('Lecture sur l\'API', false, reason)], reload: [check('Rechargement', false, reason)], exceptions: [], consoleErrors: [], consoleWarnings: [], donneesLocales: [] },
    injection: { ok: null, check: s('Injection HTML') },
    routage: { checks: { directes: s('Adresses tapées à la main'), page404: s('Page 404'), introuvable: s('Détail inexistant'), lienActif: s('Lien actif'), sansRechargement: s('Navigation sans rechargement'), rechercheAdresse: s('Recherche dans l\'adresse') } },
    chargement: { checks: { chargement: s('Chargement'), erreur: s('Erreur de chargement'), reessayer: s('Réessayer'), boucle: s('Boucle') } },
    envoi: { checks: { desactive: s('Bouton désactivé pendant l\'envoi'), echec: s('Échec d\'envoi') } },
    features: [],
    firstLoad: { exceptions: [], consoleErrors: [], consoleWarnings: [] },
    api: { ok: false, error: reason },
  };
};

const runBrowser = async (sujet, ux, dir, paths, db) => {
  const server = await startServer(dir);
  const api = await startApi(ROOT, db);
  const env = { api, paths };
  const options = { apiUrl: api.url, api, routes: paths };
  let browser = null;
  try {
    browser = await launch();
    console.log(`API : ${api.ok ? `json-server sur ${api.url}` : `indisponible (${api.error})`}`);
    const first = await openSession(browser, server.url, { apiUrl: api.url });
    const sem = await semantics(first.page);
    const tree = await reactTree(first.page);
    const firstLoad = { exceptions: [...first.exceptions], consoleErrors: [...first.consoleErrors], consoleWarnings: [...first.consoleWarnings] };
    await first.close();
    const responsive = await checkResponsive(browser, server.url, CAPTURES);
    await api.reset();
    const persistance = await checkPersistance(browser, server.url, sujet, options);
    await api.reset();
    const injection = await checkInjection(browser, server.url, sujet, options);
    await api.reset();
    const routage = await checkRoutage(browser, server.url, env);
    const chargement = await checkChargement(browser, server.url, env, sujet);
    const envoi = await checkEnvoi(browser, server.url, env, sujet);
    console.log('Routage, chargement et envoi testés.');
    const features = [];
    for (const feature of sujet.fonctionnalites) {
      features.push(await runFeature(browser, server.url, feature, ux, env));
      console.log(`  ${feature.id} ${STATUTS[features[features.length - 1].statut].label}`);
    }
    return { sem, tree, firstLoad, responsive, persistance, injection, routage, chargement, envoi, features, api: { ok: api.ok, error: api.error, url: api.url } };
  } finally {
    if (browser) await browser.close().catch(() => {});
    await api.stop();
    await server.close();
  }
};

const yesNo = (c) => (c.ok === null ? '➖' : c.ok ? '✅' : '❌');
const virgule = (n) => String(n).replace('.', ',');

const buildReport = (r, rubric, summary, meta) => {
  const out = [];
  const sujet = r.sujet ? SUJETS[r.sujet.id].titre : 'sujet non reconnu';
  const okFeatures = r.features.filter((f) => f.statut === 'ok').length;
  const ex = r.explications;
  out.push('# 📊 Évaluation automatique — Projet de fin de module 8 (React Router, API, formulaires, contexte)');
  out.push('');
  out.push(`> Générée le ${meta.date} · commit \`${meta.sha}\` · **${mdCell(r.projet.nom || 'application sans nom')}** · ${sujet} · évaluation déterministe basée uniquement sur le contrat, la fiche du sujet et le barème du module 8.`);
  out.push('');
  out.push(`## Intégration : **${virgule(summary.integration)} / 8** · Explications : **couverture ${ex.couverture} %** (16 points attribués par le coach)`);
  out.push('');
  out.push(`Fonctionnalités : **${okFeatures} / 10** · Fiches d'explication complètes : **${ex.completes || 0} / ${ex.attendus}** · Commits depuis ${r.git.since} : **${r.git.count}** sur **${r.git.days}** jour(s)`);
  out.push('');
  out.push('> ℹ️ Cette note ne porte que sur l\'**intégration** (2 points par notion). Les **16 points d\'explication** sont attribués par le coach à partir de ton `EXPLICATIONS.md` et de ta défense. Compétence validée à 16 / 24, avec au moins 3 / 4 d\'explication sur chacune des 4 notions.');
  out.push('');
  if (r.git.evaluatorTouched.length > 0) {
    out.push(`> ⚠️ Le dossier \`.github/\` a été modifié par l'apprenant (${r.git.evaluatorTouched.slice(0, 3).map((c) => `\`${mdCell(c)}\``).join(', ')}) : le coach vérifiera ce résultat.`);
    out.push('');
  }
  const blocking = r.projet.checks.filter((c) => !c.ok).concat(r.files.checks.filter((c) => !c.ok));
  if (blocking.length > 0) {
    out.push(`> ⚠️ Contrat technique : ${blocking.map((c) => mdCell(c.hint)).join(' · ')}`);
    out.push('');
  }
  if (r.api && !r.api.ok) {
    out.push(`> ⚠️ L'API n'a pas pu démarrer : ${mdCell(r.api.error || 'json-server')}. Vérifie \`db.json\`, \`json-server\` dans les devDependencies et \`URL_API\` dans \`src/api.js\`.`);
    out.push('');
  }

  out.push('## 1. Les 4 notions : intégration (/2 chacune)');
  out.push('');
  out.push('| Notion | Niveau | Points /2 | Vérifications | À corriger en priorité |');
  out.push('|---|---|:-:|:-:|---|');
  rubric.forEach((c) => {
    const todo = c.failed.slice(0, 3).map((x) => `• ${x.hint}`).join('\n');
    const plafond = c.plafond ? `\n_Plafonné à ${virgule(c.points)} : ${c.plafond}._` : '';
    out.push(`| **${mdCell(c.name)}** | ${c.level} | **${virgule(c.points)}** | ${c.passed}/${c.total} | ${mdCell(`${todo || 'Rien à signaler.'}${plafond}`)} |`);
  });
  out.push(`| **Total intégration** | | **${virgule(summary.integration)} / 8** | | Explications : 16 points attribués par le coach |`);
  out.push('');

  out.push('## 2. Fonctionnalités de la fiche');
  out.push('');
  if (r.features.length === 0) {
    out.push(`_Aucune fonctionnalité testée : ${mdCell(r.blocked)}_`);
  } else {
    out.push('Chaque scénario part d\'une API remise à zéro (les données de ton `db.json`).');
    out.push('');
    out.push('| Fonctionnalité | Statut | Tests | Requêtes envoyées | Feedback |');
    out.push('|---|---|:-:|---|---|');
    r.features.forEach((f) => {
      const details = f.details.length > 0 ? `\n${f.details.map((d) => `• ${d}`).join('\n')}` : '';
      const methodes = [...new Set((f.apiCalls || []).filter((c) => c.method !== 'GET' && c.status >= 200 && c.status < 300).map((c) => c.method))].join(', ') || '—';
      out.push(`| **${f.id}** — ${mdCell(f.titre)} | ${STATUTS[f.statut].icon} ${STATUTS[f.statut].label} | ${f.tests.passed}/${f.tests.total} | ${methodes} | ${mdCell(`${f.feedback}${details}`)} |`);
    });
  }
  out.push('');

  out.push('## 3. Détail des vérifications');
  out.push('');
  rubric.forEach((c) => {
    out.push(`### ${c.name}`);
    out.push('');
    out.push('| Vérification | Résultat | Détail |');
    out.push('|---|:-:|---|');
    c.checks.forEach((x) => out.push(`| ${mdCell(x.label)} | ${yesNo(x)} | ${x.ok === true ? '' : mdCell(x.hint)} |`));
    out.push('');
  });
  out.push('### Application');
  out.push('');
  out.push('| Vérification | Résultat | Détail |');
  out.push('|---|:-:|---|');
  const row = (label, c, okText) => out.push(`| ${label} | ${yesNo(c)} | ${mdCell(c.ok ? okText || '' : c.hint)} |`);
  const b = r.build;
  [b.install, b.build, b.lint].filter(Boolean).forEach((c) => row(`\`${c.label}\``, c, c.label === 'npm run lint' ? 'Aucune erreur' : 'OK'));
  r.persistance.premier.forEach((c) => row(`Premier lancement : ${c.label}`, c, 'OK'));
  r.persistance.reload.forEach((c) => row('Rechargement (F5)', c, 'Création → F5 → toujours là, lue sur l\'API'));
  row('Console', check('Console', r.consoleAll.length === 0, `${r.consoleAll.length} erreur(s) / avertissement(s) : ${r.consoleAll.slice(0, 3).join(' ; ')}`), 'Aucune erreur, aucun avertissement React');
  const fiche = r.donnees.checks;
  row('Fonctions de donnees.js (fiche, pour information)', check('f', fiche.length > 0 && fiche.every((c) => c.ok), `${fiche.filter((c) => c.ok).length}/${fiche.length} — ${(fiche.find((c) => !c.ok) || {}).hint || ''} Au module 8, une fonction qui fabriquait l'\`id\` peut disparaître : c'est le serveur qui le donne.`), `${fiche.length}/${fiche.length} tests réussis`);
  row('Commits', check('g', r.git.count >= 15 && r.git.days >= 6, `${r.git.count} commit(s) sur ${r.git.days} jour(s) depuis ${r.git.since} (15 sur 6 jours attendus)`), `${r.git.count} commits sur ${r.git.days} jours`);
  row('README', check('r', r.readme.ok, r.readme.checks.filter((c) => !c.ok).map((c) => c.hint).slice(0, 3).join(' ')), 'Toutes les sections du contrat');
  out.push('');
  out.push(`<sub>Code analysé : ${r.js.files.length} fichier(s) de src/, ${r.js.components.length} composant(s), ${r.faits.paths.length} route(s) : ${r.faits.paths.slice(0, 12).map((p) => `\`${p}\``).join(', ')}.</sub>`);
  out.push('');

  out.push('## 4. Explications : couverture de `EXPLICATIONS.md`');
  out.push('');
  if (!ex.exists) {
    out.push('`EXPLICATIONS.md` est introuvable : reprends le modèle du dépôt et écris une fiche par fonction et par composant de `src/`.');
  } else {
    out.push(`**${ex.completes || 0} fiche(s) complète(s) sur ${ex.attendus}** fonctions et composants de \`src/\` (${ex.couverture} %). Une fiche est complète quand ses 6 rubriques sont remplies ; **le coach juge si elles sont justes et écrites avec tes mots**, puis le confirme à ta défense.`);
    out.push('');
    out.push('| Section du modèle | Fiches | Complètes |');
    out.push('|---|:-:|:-:|');
    Object.values(ex.parNotion).forEach((n) => out.push(`| ${n.titre} | ${n.fiches} | ${n.completes} |`));
    if (ex.horsSection > 0) out.push(`| _Hors des sections du modèle_ | ${ex.horsSection} | — |`);
    out.push('');
    if (ex.horsSection > 0) {
      out.push(`> Range tes fiches dans les sections du modèle (\`## 1. Routage et navigation\`, \`## 2. API et effets\`, \`## 3. Formulaires et envoi\`, \`## 4. État partagé\`, \`## Autres composants et fonctions\`) : le coach évalue chaque notion à partir de sa section.`);
      out.push('');
    }
    if (ex.manquantes.length > 0) {
      out.push(`**Fiches manquantes (${ex.manquantes.length})** : ${ex.manquantes.slice(0, 25).map((m) => `\`${m.name}\` (${m.file})`).join(', ')}${ex.manquantes.length > 25 ? '…' : ''}`);
      out.push('');
    }
    if (ex.incompletes.length > 0) {
      out.push(`**Fiches incomplètes (${ex.incompletes.length})** : ${ex.incompletes.slice(0, 15).map((m) => `\`${m.name}\` (${m.manquantes.join(', ')})`).join(' · ')}`);
      out.push('');
    }
  }

  const captures = r.responsive.filter((x) => x.capture);
  if (captures.length > 0) {
    out.push('## 5. Captures (page d\'accueil, API démarrée)');
    out.push('');
    out.push(`| ${captures.map((x) => `${x.width} px`).join(' | ')} |`);
    out.push(`|${captures.map(() => ':-:').join('|')}|`);
    out.push(`| ${captures.map((x) => `<img src="${path.relative(path.dirname(OUTPUT), x.capture).split(path.sep).join('/')}" width="${Math.round(x.width / 4)}" alt="Capture ${x.width} px">`).join(' | ')} |`);
    out.push('');
  }

  out.push('## Comment lire cette évaluation');
  out.push('');
  out.push('L\'application est installée (`npm ci`), construite (`npm run build`) et vérifiée (`npm run lint`). Ton API est lancée avec **une copie** de ton `db.json` sur le port de `URL_API`, puis l\'application est ouverte dans Chromium (build de développement, StrictMode actif). L\'évaluation ouvre tes adresses directement, ralentit puis coupe l\'API, fait échouer un envoi, et joue les 10 fonctionnalités de ta fiche, chacune avec une API remise à zéro.');
  out.push('');
  out.push('Chaque notion est notée sur 2 : une vérification **indispensable** manquante → 0 ; une **essentielle** manquante → 1 au plus ; une **secondaire** manquante → 1,5, deux ou plus → 1. Puis les plafonds du barème : projet qui ne se lance pas → 0 partout ; moins de 5 fonctionnalités → 1 au plus ; moins de 10 fonctionnalités, console, lint, commits ou README → 1,5 au plus.');
  out.push('');
  out.push('| Statut | Signification |');
  out.push('|---|---|');
  out.push('| ⬜ Absente | Les éléments `data-test` de la fiche sont introuvables |');
  out.push('| ❌ Erreur JavaScript | Une exception s\'est produite pendant le scénario |');
  out.push('| 🟠 Partielle | Au moins une vérification du scénario échoue |');
  out.push('| ✅ Fonctionne | Toutes les vérifications du scénario réussissent, sans rechargement de page |');
  out.push('');
  out.push('> Corrige, commit, fusionne sur `develop` et push : l\'évaluation est relancée automatiquement. Le coach complète cette évaluation par la lecture de ton code, de tes explications et ta défense.');
  out.push('');
  return out.join('\n');
};

const main = async () => {
  const projet = loadProjet(ROOT);
  const files = checkFiles(ROOT);
  const sujet = loadSujet(projet.sujet);
  const ux = { notification: [], confirmation: [], erreur: [], etatVide: [] };
  const js = analyzeProject(ROOT);
  const db = checkDb(ROOT);
  const paths = [...new Set(js.files.flatMap((f) => f.routes.map((x) => x.fullPath)).filter((p) => typeof p === 'string'))];

  console.log('Installation, build et lint…');
  const build = buildProject(ROOT);
  const r = {
    projet,
    files,
    sujet,
    build,
    js,
    db,
    donnees: sujet ? testFiche(ROOT, sujet) : { exists: fs.existsSync(path.join(ROOT, 'src', 'donnees.js')), checks: [check('Fiche', false, 'Sujet inconnu : renseigne `sujet` dans projet.json.')] },
    git: gitFacts(ROOT),
    readme: checkReadme(ROOT),
    explications: checkExplications(ROOT, js),
    ux,
  };

  r.blocked = !sujet
    ? 'le sujet de `projet.json` est absent ou inconnu.'
    : !build.devDir
      ? `l'application ne se construit pas (${(build.install && !build.install.ok ? build.install.hint : build.devError) || 'build impossible'}).`
      : null;
  Object.assign(r, r.blocked ? emptyBrowserResults(r.blocked) : await runBrowser(sujet, ux, build.devDir, paths, db));
  if (build.devDir) fs.rmSync(build.devDir, { recursive: true, force: true });

  // Console : premier lancement, scénarios et test de rechargement. Les tests de routage et de chargement
  // provoquent volontairement des erreurs réseau (API coupée, 404) : ils ne comptent pas.
  const errors = [...r.firstLoad.exceptions, ...r.firstLoad.consoleErrors, ...r.features.flatMap((f) => [...f.exceptions, ...f.consoleErrors]), ...(r.persistance.exceptions || []), ...(r.persistance.consoleErrors || [])];
  const warnings = [...r.firstLoad.consoleWarnings, ...r.features.flatMap((f) => f.consoleWarnings || []), ...(r.persistance.consoleWarnings || [])];
  r.consoleAll = [...new Set([...js.syntaxErrors, ...errors, ...warnings])];

  const rubric = scoreRubric(r);
  const summary = summarize(rubric);
  const report = buildReport(r, rubric, summary, {
    date: `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    sha: currentSha(ROOT),
  });
  fs.writeFileSync(OUTPUT, report);

  rubric.forEach((c) => console.log(`${String(c.points).padEnd(3)}/2  ${c.name.padEnd(36)} ${c.passed}/${c.total}${c.failed.length ? ` — ${c.failed[0].label}` : ''}`));
  console.log(`\nIntégration : ${summary.integration}/8 · explications : couverture ${r.explications.couverture} % → ${path.relative(process.cwd(), OUTPUT) || OUTPUT}`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
