#!/usr/bin/env node
'use strict';

/**
 * Évaluation automatique — Projet de fin de module 7 (application React + localStorage, CSS ou Tailwind).
 * Usage : node .github/evaluation/evaluate.js [dossierDuDepot] [fichierDeSortie]
 * Les captures sont écrites dans evaluation/captures/ à côté du fichier de sortie.
 */

const fs = require('node:fs');
const path = require('node:path');

const { loadProjet, checkFiles, SUJETS } = require('./lib/projet');
const { buildProject } = require('./lib/build');
const { analyzeProject } = require('./lib/static');
const { analyzeCss } = require('./lib/css');
const { semantics } = require('./lib/html');
const { reactTree } = require('./lib/arbre');
const { testFiche } = require('./lib/fiche');
const { gitFacts, currentSha } = require('./lib/git');
const { checkReadme } = require('./lib/readme');
const { checkPages } = require('./lib/pages');
const { startServer } = require('./lib/server');
const { launch, openSession } = require('./lib/browser');
const { runFeature, STATUTS } = require('./lib/fonctionnalites');
const { checkResponsive } = require('./lib/responsive');
const { checkClavier } = require('./lib/clavier');
const { runLighthouse } = require('./lib/lighthouse');
const { checkPersistance, checkInjection } = require('./lib/persistance');
const { scoreRubric, summarize } = require('./lib/rubric');
const { check, skip } = require('./lib/rules');
const { mdCell } = require('./lib/text');

const ROOT = path.resolve(process.argv[2] || process.cwd());
const OUTPUT = path.resolve(process.argv[3] || path.join(ROOT, 'evaluation.md'));
const CAPTURES = path.join(path.dirname(OUTPUT), 'evaluation', 'captures');

const loadSujet = (id) => (id ? require(`./sujets/${id}`) : null);

const emptyBrowserResults = (reason) => ({
  sem: { facts: { main: false, nav: false, logo: false }, checks: [check('Structure', false, reason)], labels: check('Un label par champ', false, reason) },
  tree: { react: false, components: [], strictMode: false, depth: 0 },
  responsive: [375, 768, 1280].map((width) => ({ width, capture: null, check: check(`${width} px`, false, reason) })),
  clavier: { checks: [check('Clavier', false, reason)] },
  lighthouse: { ok: false, score: null, failing: [] },
  persistance: { premier: [check('Données de démonstration', false, reason), check('Clé', false, reason)], reload: [check('Rechargement', false, reason)], exceptions: [], consoleErrors: [], consoleWarnings: [] },
  injection: { ok: null, check: skip('Injection HTML', reason) },
  features: [],
  firstLoad: { exceptions: [], consoleErrors: [], consoleWarnings: [] },
});

const runBrowser = async (sujet, ux, dir) => {
  const server = await startServer(dir);
  const browser = await launch();
  try {
    const first = await openSession(browser, server.url);
    const sem = await semantics(first.page);
    const tree = await reactTree(first.page);
    const firstLoad = { exceptions: [...first.exceptions], consoleErrors: [...first.consoleErrors], consoleWarnings: [...first.consoleWarnings] };
    await first.close();
    const responsive = await checkResponsive(browser, server.url, CAPTURES);
    const clavier = await checkClavier(browser, server.url);
    const persistance = await checkPersistance(browser, server.url, sujet);
    const injection = await checkInjection(browser, server.url, sujet);
    const features = [];
    for (const feature of sujet.fonctionnalites) {
      features.push(await runFeature(browser, server.url, feature, ux));
      console.log(`  ${feature.id} ${STATUTS[features[features.length - 1].statut].label}`);
    }
    await browser.close();
    const lighthouse = await runLighthouse(server.url);
    return { sem, tree, firstLoad, responsive, clavier, persistance, injection, features, lighthouse };
  } finally {
    await browser.close().catch(() => {});
    await server.close();
  }
};

const yesNo = (c) => (c.ok === null ? '➖' : c.ok ? '✅' : '❌');

const buildReport = (r, rubric, summary, meta) => {
  const out = [];
  const sujet = r.sujet ? SUJETS[r.sujet.id].titre : 'sujet non reconnu';
  out.push('# 📊 Évaluation automatique — Projet de fin de module 7 (React)');
  out.push('');
  out.push(`> Générée le ${meta.date} · commit \`${meta.sha}\` · **${mdCell(r.projet.nom || 'application sans nom')}** · ${sujet} · ${r.css.tailwind ? 'Tailwind CSS' : 'CSS classique'} · évaluation déterministe basée uniquement sur le brief, la fiche du sujet et le barème.`);
  out.push('');
  out.push(`## Note : **${summary.total} / 18** · **${String(summary.sur20).replace('.', ',')} / 20** · ${summary.niveau}`);
  out.push('');
  const ok = r.features.filter((f) => f.statut === 'ok').length;
  out.push(`Fonctionnalités : **${ok} / 10** · Compétence C3 ${summary.validee ? '✅ **validée**' : `❌ **non validée** (${summary.total < 12 ? 'moins de 12 / 18' : `critère à 0 : ${summary.zero.join(', ')}`})`}`);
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

  out.push('## 1. Fonctionnalités de la fiche');
  out.push('');
  if (r.features.length === 0) {
    out.push(`_Aucune fonctionnalité testée : ${mdCell(r.blocked)}_`);
  } else {
    out.push('| Fonctionnalité | Statut | Tests | Feedback |');
    out.push('|---|---|:-:|---|');
    r.features.forEach((f) => {
      const details = f.details.length > 0 ? `\n${f.details.map((d) => `• ${d}`).join('\n')}` : '';
      out.push(`| **${f.id}** — ${mdCell(f.titre)} | ${STATUTS[f.statut].icon} ${STATUTS[f.statut].label} | ${f.tests.passed}/${f.tests.total} | ${mdCell(`${f.feedback}${details}`)} |`);
    });
  }
  out.push('');

  out.push('## 2. Vérifications techniques');
  out.push('');
  out.push('| Vérification | Résultat | Détail |');
  out.push('|---|:-:|---|');
  const row = (label, c, okText) => out.push(`| ${label} | ${yesNo(c)} | ${mdCell(c.ok ? okText || '' : c.hint)} |`);
  const b = r.build;
  const lh = r.lighthouse;
  const js = r.js;
  [b.install, b.build, b.lint].filter(Boolean).forEach((c) => row(`\`${c.label}\``, c, c.label === 'npm run lint' ? 'Aucune erreur' : 'OK'));
  r.sem.checks.filter((c) => !c.ok).forEach((c) => row('JSX sémantique', c));
  if (r.sem.checks.every((c) => c.ok)) row('JSX sémantique', check('s', true), 'header, nav, main, footer, un seul h1');
  row('Labels', r.sem.labels, 'Chaque champ a son label');
  row(
    'Accessibilité Lighthouse',
    lh.score === null ? skip('Lighthouse', `Lighthouse n'a pas pu s'exécuter${lh.error ? ` : ${lh.error}` : ''}.`) : check('Lighthouse', lh.score >= 90, `${lh.score} / 100 — à corriger : ${lh.failing.slice(0, 4).join(' ; ')}`),
    `${lh.score} / 100`,
  );
  r.responsive.forEach((x) => row(`Responsive ${x.width} px`, x.check, 'Aucun défilement horizontal'));
  r.clavier.checks.forEach((c) => row(c.label, c, r.clavier.reached ? `${r.clavier.reached} contrôle(s) atteint(s) avec Tab` : ''));
  const names = r.tree.components.map((c) => (c.count > 1 ? `${c.name} ×${c.count}` : c.name));
  row('Arbre des composants', check('t', r.tree.react && names.length >= 8, r.tree.react ? `${names.length} composant(s) affiché(s) : ${names.join(', ')}` : 'Aucune racine React dans la page.'), names.join(', '));
  r.persistance.premier.forEach((c) => row(`Premier lancement : ${c.label}`, c, 'OK'));
  r.persistance.reload.forEach((c) => row('Rechargement (F5)', c, 'Action → rechargement → état conservé'));
  row('Injection HTML', r.injection.check, 'La saisie piégée reste du texte');
  row('Console', check('Console', r.consoleAll.length === 0, `${r.consoleAll.length} erreur(s) / avertissement(s) : ${r.consoleAll.slice(0, 2).join(' ; ')}`), 'Aucune erreur, aucun avertissement React');
  const fiche = r.donnees.checks;
  row('Fonctions de donnees.js', check('f', fiche.length > 0 && fiche.every((c) => c.ok), `${fiche.filter((c) => c.ok).length}/${fiche.length} : ${(fiche.find((c) => !c.ok) || {}).hint || ''}`), `${fiche.length}/${fiche.length} tests réussis`);
  row('Commits', check('g', r.git.count >= 15 && r.git.days >= 6, `${r.git.count} commit(s) sur ${r.git.days} jour(s) (15 sur 6 jours attendus)`), `${r.git.count} commits sur ${r.git.days} jours`);
  row('README', check('r', r.readme.ok, (r.readme.checks.find((c) => !c.ok) || {}).hint), 'Complet, avec « Du JavaScript vanilla à React »');
  row('GitHub Pages', r.pages, `En ligne (build) : ${r.projet.data.pages || ''}`);
  out.push('');
  out.push(`<sub>Code analysé : ${js.files.length} fichier(s) de src/, ${js.components.length} composant(s), ${js.useState} useState · styles : ${r.css.tailwind ? `Tailwind CSS (${r.css.themeTokens} jeton(s) @theme)` : `CSS (${r.css.variables} variable(s))`}.</sub>`);
  out.push('');

  out.push('## 3. Barème officiel (/18)');
  out.push('');
  out.push('| Critère | Niveau | Points /3 | Feedback |');
  out.push('|---|---|:-:|---|');
  rubric.forEach((c) => {
    const todo = c.points < 3 && c.failed.length > 0 ? `\nÀ corriger : ${c.failed.slice(0, 3).join(' ')}` : '';
    out.push(`| ${mdCell(c.name)} | ${c.level} (${c.percent} %) | **${c.points}** | ${mdCell(`${c.feedback}\n_${c.detail}_${todo}`)} |`);
  });
  out.push(`| **Total** | ${summary.niveau} | **${summary.total} / 18** | Note sur 20 : **${String(summary.sur20).replace('.', ',')}** |`);
  out.push('');

  const captures = r.responsive.filter((x) => x.capture);
  if (captures.length > 0) {
    out.push('## 4. Captures (premier lancement)');
    out.push('');
    out.push(`| ${captures.map((x) => `${x.width} px`).join(' | ')} |`);
    out.push(`|${captures.map(() => ':-:').join('|')}|`);
    out.push(`| ${captures.map((x) => `<img src="${path.relative(path.dirname(OUTPUT), x.capture).split(path.sep).join('/')}" width="${Math.round(x.width / 4)}" alt="Capture ${x.width} px">`).join(' | ')} |`);
    out.push('');
  }

  out.push('## Comment lire cette évaluation');
  out.push('');
  out.push('| Statut | Signification |');
  out.push('|---|---|');
  out.push('| ⬜ Absente | Les éléments `data-test` de la fiche sont introuvables |');
  out.push('| ❌ Erreur JavaScript | Une exception s\'est produite pendant le scénario |');
  out.push('| 🟠 Partielle | Au moins une vérification du scénario échoue (cas limites compris) |');
  out.push('| ✅ Fonctionne | Toutes les vérifications du scénario réussissent, sans rechargement de page |');
  out.push('');
  out.push('L\'application est construite avec `npm run build`, puis testée dans un build de développement (StrictMode et avertissements React actifs). Chaque scénario part d\'un localStorage vide (données de démonstration). Chaque critère est noté de 0 à 3 à partir des vérifications ci-dessus, puis plafonné selon les règles du barème (ex. état modifié avec `push` → 1 au plus ; faille d\'injection ou build en échec → 0). Note sur 20 = total sur 18 × 10 ÷ 9 ; compétence C3 validée à partir de 12 / 18, sans aucun critère à 0.');
  out.push('');
  out.push('> ℹ️ Le coach complète cette évaluation : ressemblance avec le produit d\'origine, React DevTools, démo comparant ta version vanilla et ta version React, explication de ton code. Corrige, commit, merge sur `develop` et push : l\'évaluation est relancée automatiquement.');
  out.push('');
  return out.join('\n');
};

const main = async () => {
  const projet = loadProjet(ROOT);
  const files = checkFiles(ROOT);
  const sujet = loadSujet(projet.sujet);
  const ux = { notification: [], confirmation: [], erreur: [], etatVide: [] };
  const js = analyzeProject(ROOT);

  console.log('Installation, build et lint…');
  const build = buildProject(ROOT);
  const r = {
    projet,
    files,
    sujet,
    build,
    js,
    css: analyzeCss(ROOT, js.classNames),
    donnees: sujet ? testFiche(ROOT, sujet) : { exists: fs.existsSync(path.join(ROOT, 'src', 'donnees.js')), checks: [check('Fiche', false, 'Sujet inconnu : renseigne `sujet` dans projet.json.')] },
    git: gitFacts(ROOT),
    readme: checkReadme(ROOT, projet.data),
    pages: await checkPages(projet.data),
    ux,
  };

  r.blocked = !sujet
    ? 'le sujet de `projet.json` est absent ou inconnu.'
    : !build.devDir
      ? `l'application ne se construit pas (${(build.install && !build.install.ok ? build.install.hint : build.devError) || 'build impossible'}).`
      : null;
  Object.assign(r, r.blocked ? emptyBrowserResults(r.blocked) : await runBrowser(sujet, ux, build.devDir));
  if (build.devDir) fs.rmSync(build.devDir, { recursive: true, force: true });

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

  rubric.forEach((c) => console.log(`${String(c.points)}/3  ${c.name.padEnd(52)} ${c.detail}`));
  console.log(`\nNote : ${summary.total}/18 (${summary.sur20}/20) → ${path.relative(process.cwd(), OUTPUT) || OUTPUT}`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
