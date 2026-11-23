'use strict';

const { check } = require('./rules');

// Barème officiel du module 7 : 6 critères × 3 points. Les textes de niveau sont repris du barème.
const LEVELS = ['Débutant : Insuffisant', 'En développement : À améliorer', 'Compétent : Satisfaisant', 'Avancé'];

const toLevel = (ratio) => {
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.65) return 2;
  if (ratio >= 0.35) return 1;
  return 0;
};

// Une preuve pondérée ; ok === null = non mesurable, exclue du calcul.
const proof = (w, c) => ({ ...c, w });
const weighted = (proofs) => {
  const counted = proofs.filter((p) => p.ok !== null);
  const total = counted.reduce((sum, p) => sum + p.w, 0);
  return total === 0 ? 0 : counted.reduce((sum, p) => sum + (p.ok ? p.w : 0), 0) / total;
};
const share = (checks) => {
  const counted = checks.filter((c) => c.ok !== null);
  return counted.length === 0 ? null : counted.filter((c) => c.ok).length / counted.length;
};
const fromShare = (w, label, checks, min, hint) => {
  const value = share(checks);
  return proof(w, { label, ok: value === null ? null : value >= min, hint: hint || (checks.find((c) => c.ok === false) || {}).hint || label });
};
const where = (list, n = 3) => list.slice(0, n).map((x) => `${x.file} l.${x.line}`).join(', ');
const firstFail = (checks) => (checks.find((c) => c.ok === false) || {}).hint;

const CRITERIA = [
  {
    name: 'Intégration JSX/CSS et responsive',
    texts: [
      'Interface faite de div, aucune adaptation au mobile, débordement horizontal à toutes les largeurs.',
      'Sémantique partielle (div à la place de nav ou main, champs sans label). Application difficile à utiliser sur mobile. Valeurs CSS répétées en dur.',
      'Structure sémantique et responsive corrects. Lighthouse entre 80 et 89, ou un défaut de mise en page à une seule largeur.',
      'JSX sémantique (header, nav, main, footer, un seul h1), un label relié par htmlFor à chaque champ, accessibilité Lighthouse d\'au moins 90, tout au clavier avec un focus visible. Aucun défilement horizontal aux trois largeurs ; Flexbox et Grid choisis à bon escient ; couleurs et espacements en variables CSS (ou en jetons @theme avec Tailwind).',
    ],
    score: (r) => {
      const lh = r.lighthouse.score;
      const overflow = r.responsive.filter((x) => x.check.ok === false).length;
      const css = r.css;
      const proofs = [
        proof(3, check('Lighthouse ≥ 90', lh === null ? null : lh >= 90, `Accessibilité Lighthouse : ${lh} / 100 (90 attendu).`)),
        fromShare(2, 'JSX sémantique', r.sem.checks, 1),
        proof(2, r.sem.labels),
        fromShare(3, 'Responsive', r.responsive.map((x) => x.check), 1),
        fromShare(2, 'Clavier', r.clavier.checks, 1),
        proof(1, check(
          'Variables CSS',
          css.tokensOk,
          css.tailwind
            ? `Tailwind : ${css.themeTokens} jeton(s) dans \`@theme\` : déclare ta palette (au moins 3 jetons, ex. \`--color-marque\`) dans \`@theme\`, ou au moins 5 variables dans :root.`
            : `${css.variables} variable(s) CSS dans :root et ${css.varUses} var() : mets couleurs et espacements en variables.`,
        )),
        proof(1, check('Pas de valeurs en dur répétées', css.repeatedColors.length === 0, `Couleurs répétées en dur : ${css.repeatedColors.slice(0, 3).map((c) => `\`${c.value}\` ×${c.n}`).join(', ')}${css.tailwind ? ' (classes `bg-[#…]` comprises : crée un jeton dans `@theme`)' : ''}.`)),
        proof(1, check('Flexbox et Grid', css.flex && css.grid, `Flexbox et Grid doivent être utilisés tous les deux, chacun à bon escient${css.tailwind ? ' (classes `flex` et `grid`, ou CSS)' : ''}.`)),
      ];
      const caps = [];
      if (!r.tree.react) caps.push({ max: 0, reason: 'aucune application React affichée' });
      if (overflow === 3) caps.push({ max: 0, reason: 'débordement horizontal aux trois largeurs' });
      if (lh !== null && lh < 80) caps.push({ max: 1, reason: `Lighthouse ${lh} < 80` });
      if (r.sem.labels.ok === false || !r.sem.facts.main || !r.sem.facts.nav) caps.push({ max: 1, reason: 'sémantique partielle (nav, main ou labels)' });
      if (lh !== null && lh < 90) caps.push({ max: 2, reason: `Lighthouse ${lh} < 90` });
      if (overflow > 0) caps.push({ max: 2, reason: 'défilement horizontal à une largeur' });
      return { proofs, caps, detail: `Lighthouse ${lh === null ? 'n/a' : lh} · débordements ${overflow}/3 · ${css.tailwind ? 'Tailwind CSS' : 'CSS classique'}` };
    },
  },
  {
    name: 'Interface (UI) et expérience utilisateur (UX)',
    texts: [
      'Interface brute ; l\'utilisateur reste bloqué ou perd des données sans avertissement.',
      'Ressemblance lointaine avec le produit, incohérences de couleurs ou d\'espacements, plusieurs éléments d\'UX manquants.',
      'Interface fidèle et cohérente, mais finitions inégales, ou un élément d\'UX manquant.',
      'L\'interface évoque immédiatement le produit d\'origine, avec sa propre identité (nom, logo, palette). Finitions soignées : états hover, focus, active, transitions. États vides, confirmation avant suppression, notification après chaque action, messages d\'erreur précis ; aucun parcours bloquant.',
    ],
    score: (r) => {
      const css = r.css;
      const nameOk = r.projet.checks.filter((c) => /Nom/.test(c.label));
      const ux = {
        etatVide: fromShare(2, 'États vides', r.ux.etatVide, 0.75, 'États vides absents ou non affichés.'),
        confirmation: fromShare(2, 'Confirmation avant suppression', r.ux.confirmation, 1, 'Au moins une suppression se fait sans confirmation.'),
        notification: fromShare(2, 'Notification après action', r.ux.notification, 0.75, 'Pas de notification `[data-test="notification"]` après les actions.'),
        erreur: fromShare(1, 'Messages d\'erreur', r.ux.erreur, 0.75, 'Les saisies invalides ne sont pas refusées avec un message précis.'),
      };
      const finitions = [css.hover, css.focus, css.active, css.transition].filter(Boolean).length;
      const proofs = [
        proof(1, check('Identité propre (nom)', nameOk.length > 0 && nameOk.every((c) => c.ok), (nameOk.find((c) => !c.ok) || { hint: 'Nom de l\'application absent de projet.json.' }).hint)),
        proof(1, check('Logo dans l\'en-tête', r.sem.facts.logo, 'Aucun logo (`<img>` ou `<svg>`) dans le `<header>`.')),
        proof(2, check('États hover, focus, active, transitions', finitions === 4, `Finitions : ${finitions}/4 (:hover, :focus-visible, :active, transition${css.tailwind ? ' — ou hover:, focus-visible:, active:, transition' : ''}).`)),
        ...Object.values(ux),
        proof(1, check('Aucun parcours bloquant', r.features.every((f) => f.statut !== 'erreur'), 'Une exception JavaScript bloque au moins une fonctionnalité.')),
      ];
      const missing = Object.values(ux).filter((p) => p.ok === false).map((p) => p.label);
      const caps = [];
      if (!r.tree.react || css.size < 300) caps.push({ max: 0, reason: 'aucun travail de design' });
      if (missing.length >= 2) caps.push({ max: 1, reason: `éléments d'UX manquants : ${missing.join(', ')}` });
      if (missing.length === 1) caps.push({ max: 2, reason: `élément d'UX manquant : ${missing[0]}` });
      if (proofs[0].ok === false || proofs[1].ok === false) caps.push({ max: 2, reason: 'pas d\'identité propre (nom ou logo)' });
      return { proofs, caps, detail: `${missing.length === 0 ? 'Tous les éléments d\'UX sont présents' : `Manquant : ${missing.join(', ')}`} · la ressemblance avec le produit est appréciée par le coach` };
    },
  },
  {
    name: 'Fonctionnalités et CRUD',
    texts: [
      'Moins de 5 fonctionnalités fonctionnent.',
      '5 à 7 fonctionnalités fonctionnent, ou le CRUD est incomplet.',
      '8 ou 9 fonctionnalités fonctionnent, et le CRUD est complet.',
      'Les 10 fonctionnalités fonctionnent, sans rechargement de page. Créer, afficher, modifier et supprimer marchent dans tous les cas testés, y compris les cas limites (champ vide, liste vide).',
    ],
    direct: (r) => {
      const ok = r.features.filter((f) => f.statut === 'ok').length;
      const crud = ['create', 'read', 'update', 'delete'].map((k) => r.features.find((f) => [].concat(f.crud || []).includes(k))).filter(Boolean);
      const crudOk = crud.length === 4 && crud.every((f) => f.statut === 'ok');
      let points = 0;
      if (ok === 10) points = 3;
      else if (ok >= 8 && crudOk) points = 2;
      else if (ok >= 5) points = 1;
      const missing = crud.filter((f) => f.statut !== 'ok').map((f) => f.id);
      return { points, ratio: ok / 10, detail: `${ok}/10 fonctionnalités · CRUD ${crudOk ? 'complet' : `incomplet (${missing.join(', ')})`}` };
    },
  },
  {
    name: 'Composants, props et composition',
    texts: [
      'Tout le code dans App.jsx, ou une simple copie du HTML du module 6 sans découpage.',
      'Deux à quatre composants géants ; JSX copié-collé au lieu d\'un composant avec des props ; composant déclaré à l\'intérieur d\'un autre.',
      'Découpage correct, mais un ou deux composants trop gros (plus de 150 lignes), ou de la logique de données mélangée au JSX, ou une méthode de tableau absente.',
      'Au moins 8 composants, un par fichier, nommés par leur rôle. Au moins un composant réutilisé avec des props différentes et un composant qui utilise children. Props déstructurées, jamais modifiées ; les données descendent par les props, les actions remontent par des fonctions reçues en props. Composants purs. Fonctions de données pures dans donnees.js, sans React, avec find, filter, map, some, tri sur une copie et reduce. Règles de code Kadea respectées.',
    ],
    score: (r) => {
      const js = r.js;
      const d = js.donnees;
      const inComponents = js.componentFiles.reduce((n, f) => n + f.components.length, 0);
      const treeNames = r.tree.components.map((c) => c.name);
      const methods = ['find', 'filter', 'map', 'some', 'reduce'].filter((m) => !d.methods.has(m));
      const sortOk = d.sortCopy > 0 && d.sortInPlace.length === 0;
      const missingMethods = [...methods, ...(sortOk ? [] : ['tri sur une copie'])];
      const rules = [
        check('Aucun var', js.varCount === 0, `${js.varCount} \`var\` : utilise \`const\` / \`let\`.`),
        check('===', js.looseEq.length === 0, `\`==\` / \`!=\` : ${where(js.looseEq)}.`),
        check('Fléchées', js.classicFunctions.length === 0, `Mot-clé \`function\` : ${where(js.classicFunctions)} → \`const Nom = () => …\`.`),
        check('Gabarits', js.concat.length === 0, `Concaténation avec + : ${where(js.concat)} → gabarit littéral.`),
        check('const par défaut', js.letNeverReassigned.length === 0, `\`let\` jamais réassigné : ${js.letNeverReassigned.slice(0, 3).map((l) => `\`${l.name}\``).join(', ')} → \`const\`.`),
        check('return dans chaque callback', js.callbacksWithoutReturn.length === 0, `Callback sans return : ${js.callbacksWithoutReturn.slice(0, 3).map((c) => `.${c.method}() ${c.file} l.${c.line}`).join(', ')}.`),
      ];
      const proofs = [
        proof(3, check('Au moins 8 composants', inComponents >= 8, `${inComponents} composant(s) dans \`src/components/\` : au moins 8 attendus (un par rôle : en-tête, formulaire, carte, liste, modale…).`)),
        proof(1, check('Arbre des composants', treeNames.length >= 8, `L'arbre React affiché ne contient que ${treeNames.length} composant(s) : ${treeNames.slice(0, 8).join(', ') || 'aucun'}.`)),
        proof(1, check('Un composant par fichier, nommé par son rôle', js.multiPerFile.length === 0 && js.misnamed.length === 0, js.multiPerFile.length > 0 ? `Plusieurs composants dans : ${js.multiPerFile.join(', ')}.` : `Nom de fichier différent du composant : ${js.misnamed.join(', ')}.`)),
        proof(2, check('Composant réutilisé avec des props différentes', js.reused.length > 0, 'Aucun composant utilisé à deux endroits avec des props différentes (ex. `<Bouton variante="danger">` et `<Bouton variante="discret">`).')),
        proof(1, check('Composant avec children', js.withChildren.length > 0, 'Aucun composant ne reçoit `children` (ex. `<Modale titre="…">…</Modale>`).')),
        proof(1, check('Props déstructurées', js.notDestructured.length === 0, `Props non déstructurées : ${js.notDestructured.slice(0, 3).map((c) => `\`${c.name}\``).join(', ')} → \`({ note, onSupprimer }) =>\`.`)),
        proof(1, check('Props jamais modifiées', js.propsMutations.length === 0, `Prop modifiée : ${js.propsMutations.slice(0, 2).map((m) => `${m.what} (${m.file} l.${m.line})`).join(', ')}.`)),
        proof(1, check('Aucun composant dans un autre', js.nested.length === 0, `Composant déclaré dans un autre : ${js.nested.slice(0, 3).map((n) => `\`${n.name}\` dans \`${n.parent}\` (${n.file} l.${n.line})`).join(', ')} → sors-le dans son fichier.`)),
        proof(1, check('Composants de 150 lignes au plus', js.tooLong.length === 0, `Composant(s) trop gros : ${js.tooLong.map((c) => `\`${c.name}\` (${c.lines} lignes)`).join(', ')} → découpe-les.`)),
        proof(1, check('Logique de données hors du JSX', js.dataInJsx.length <= 3, `${js.dataInJsx.length} appels filter/find/sort/reduce… dans les composants (${where(js.dataInJsx)}) → déplace-les dans des fonctions de donnees.js.`)),
        fromShare(3, 'Fonctions de la fiche', r.donnees.checks, 0.9),
        proof(2, check('donnees.js pur, sans React', d.exists && d.external.length === 0 && !d.jsx && d.dom.length === 0, !d.exists ? '`src/donnees.js` absent.' : `\`src/donnees.js\` utilise ${[...d.external, ...d.dom, ...(d.jsx ? ['du JSX'] : [])].map((x) => `\`${x}\``).join(', ')} : les fonctions de données sont pures, sans React ni DOM.`)),
        proof(2, check('Méthodes de tableau dans donnees.js', missingMethods.length === 0, `Dans \`src/donnees.js\`, absent(e)s : ${missingMethods.join(', ')}${d.sortInPlace.length > 0 ? ` (\`.sort()\` sur l'original l.${d.sortInPlace[0].line} → \`[...liste].sort()\`)` : ''}.`)),
        fromShare(2, 'Règles de code Kadea', rules, 1),
      ];
      const caps = [];
      if (inComponents === 0) caps.push({ max: 0, reason: 'aucun composant dans src/components/ : tout le code est dans App.jsx' });
      if (inComponents <= 4 || js.nested.length > 0) caps.push({ max: 1, reason: inComponents <= 4 ? `seulement ${inComponents} composant(s)` : 'composant déclaré à l\'intérieur d\'un autre' });
      if (js.tooLong.length > 0) caps.push({ max: 2, reason: 'composant de plus de 150 lignes' });
      if (js.dataInJsx.length > 3) caps.push({ max: 2, reason: 'logique de données mélangée au JSX' });
      if (missingMethods.length > 0) caps.push({ max: 2, reason: `méthode absente : ${missingMethods.join(', ')}` });
      if (js.varCount > 0 || js.looseEq.length > 0) caps.push({ max: 2, reason: 'présence de var ou de ==' });
      return { proofs, caps, detail: `${inComponents} composants · réutilisé : ${js.reused.slice(0, 2).join(', ') || '—'} · children : ${js.withChildren.slice(0, 2).join(', ') || '—'} · fiche ${Math.round((share(r.donnees.checks) || 0) * 100)} %` };
    },
  },
  {
    name: 'État, événements et persistance',
    texts: [
      'Aucune persistance, ou l\'application ne réagit pas aux actions.',
      'État modifié directement (push, splice) avec des bugs d\'affichage, DOM manipulé à la main, persistance partielle ou erreur au premier lancement.',
      'Un seul écart : une valeur dérivée stockée en double, une partie de l\'état non sauvegardée, ou des key basées sur l\'index.',
      'État minimal avec useState, placé au bon niveau ; valeurs dérivées calculées pendant le rendu ; mises à jour sans modifier l\'état existant ; formulaires contrôlés avec onSubmit et preventDefault() ; listes avec des key stables. Persistance sous la clé kadea-react-<sujet> : lecture à l\'initialisation de l\'état, sauvegarde dans un useEffect, données de démonstration au premier lancement ; tout l\'état survit au rechargement.',
    ],
    score: (r) => {
      const js = r.js;
      const p = r.persistance;
      const premier = (label) => p.premier.find((c) => c.label.includes(label)) || check(label, false);
      const reloads = r.features.some((f) => f.details.some((d) => /rechargée/.test(d)));
      const key = premier('Clé');
      const demo = premier('démonstration');
      const reload = p.reload[0] || check('Rechargement', false);
      const keyWarnings = r.consoleAll.filter((m) => /unique "key" prop|same key/i.test(m));
      const ecartsChecks = {
        derived: check('Valeurs dérivées calculées au rendu', js.setStateInEffect.length === 0, `\`${(js.setStateInEffect[0] || {}).setter}()\` appelé dans un useEffect (${where(js.setStateInEffect, 2)}) : calcule la valeur pendant le rendu au lieu de la stocker en double.`),
        keys: check('key stables', js.indexKeys.length === 0 && keyWarnings.length === 0, keyWarnings.length > 0 ? `React signale : « ${keyWarnings[0].slice(0, 100)} » → \`key={element.id}\`.` : `key basée sur l'index (${where(js.indexKeys, 2)}) → \`key={element.id}\`.`),
        init: check('Lecture à l\'initialisation de l\'état', js.useStateCharger, '`charger()` n\'est pas appelé dans `useState(...)` : `useState(() => charger() ?? creerDonneesDemo())`.'),
        effect: check('Sauvegarde dans un useEffect', js.effectsSaving > 0, '`sauvegarder()` n\'est appelé dans aucun `useEffect` : `useEffect(() => sauvegarder(etat), [etat])`.'),
        controlled: check('Formulaires contrôlés', js.fields.length > 0 && js.uncontrolled.length === 0, js.fields.length === 0 ? 'Aucun champ de formulaire dans le JSX.' : `Champ(s) non contrôlé(s) : ${where(js.uncontrolled)} → \`value={…}\` (ou \`checked\`) + \`onChange\`.`),
      };
      const mutations = check('État jamais modifié directement', js.stateMutations.length === 0, `État modifié directement : ${js.stateMutations.slice(0, 2).map((m) => `${m.what} (${m.file} l.${m.line})`).join(', ')} → crée une copie (\`[...liste, x]\`, \`{ ...objet }\`, map, filter).`);
      const dom = check('Aucune manipulation du DOM', js.domManipulation.length === 0, `DOM manipulé à la main : ${js.domManipulation.slice(0, 3).map((m) => `${m.what} (${m.file} l.${m.line})`).join(', ')} → laisse React afficher l'état.`);
      const proofs = [
        proof(1, check('useState', js.useState > 0 && r.tree.react, r.tree.react ? 'Aucun `useState` dans le code.' : 'Aucune application React détectée dans la page (`createRoot` dans src/main.jsx).')),
        proof(2, ecartsChecks.init),
        proof(2, ecartsChecks.effect),
        proof(2, key),
        proof(2, demo),
        proof(2, reload),
        proof(2, mutations),
        proof(1, ecartsChecks.derived),
        proof(1, ecartsChecks.controlled),
        proof(1, check('onSubmit + preventDefault()', js.onSubmit > 0 && js.preventDefault > 0, 'Formulaires à écouter avec `onSubmit` et `event.preventDefault()`.')),
        proof(1, ecartsChecks.keys),
        proof(1, check('Aucun rechargement', !reloads, 'La page se recharge pendant certaines actions.')),
        proof(1, check('localStorage seulement dans stockage.js', js.localStorageOutside.length === 0, `localStorage utilisé hors de \`src/stockage.js\` : ${js.localStorageOutside.join(', ')}.`)),
        proof(1, dom),
      ];
      const ecarts = Object.values(ecartsChecks).concat(demo).filter((c) => !c.ok).map((c) => c.label);
      const caps = [];
      if (!r.tree.react || (!key.ok && !reload.ok)) caps.push({ max: 0, reason: r.tree.react ? 'aucune persistance' : 'pas d\'application React' });
      if (!mutations.ok) caps.push({ max: 1, reason: 'état modifié directement' });
      if (!dom.ok) caps.push({ max: 1, reason: 'DOM manipulé à la main' });
      if (reloads || p.exceptions.length > 0 || !reload.ok) caps.push({ max: 1, reason: reloads ? 'rechargements de page' : p.exceptions.length > 0 ? 'erreur au premier lancement' : 'persistance partielle' });
      if (ecarts.length >= 2) caps.push({ max: 1, reason: `écarts : ${ecarts.join(', ')}` });
      if (ecarts.length === 1) caps.push({ max: 2, reason: `un écart : ${ecarts[0]}` });
      return { proofs, caps, detail: `Clé ${key.ok ? '✅' : '❌'} · démo ${demo.ok ? '✅' : '❌'} · rechargement ${reload.ok ? '✅' : '❌'} · ${js.useState} useState · mutations ${js.stateMutations.length}` };
    },
  },
  {
    name: 'Bonnes pratiques, Git, déploiement et documentation',
    texts: [
      'Faille d\'injection, application pas en ligne, tout le code en un seul commit, ou incapable d\'expliquer son propre code.',
      'Deux ou trois sont faibles, par exemple des commits regroupés en fin de projet ou un README succinct.',
      'Un de ces éléments est faible.',
      'Aucune erreur ni aucun avertissement React dans la console ; jamais de dangerouslySetInnerHTML ni de manipulation du DOM ; npm run lint sans erreur ; au moins 15 commits sur au moins 6 jours, aux messages explicites, sans node_modules ; application construite et en ligne à l\'adresse de projet.json ; README complet avec une partie « Du JavaScript vanilla à React » ; démo claire qui compare les deux versions et défend les choix techniques.',
    ],
    score: (r) => {
      const g = r.git;
      const js = r.js;
      const b = r.build;
      const buildOk = Boolean(b.build && b.build.ok);
      const elements = [
        check('Console sans erreur ni avertissement React', r.consoleAll.length === 0, `${r.consoleAll.length} erreur(s) / avertissement(s) dans la console, ex. « ${(r.consoleAll[0] || '').slice(0, 140)} ».`),
        check(
          'Code sûr (pas de dangerouslySetInnerHTML ni de DOM manuel)',
          js.dangerous.length === 0 && js.domManipulation.length === 0 && r.injection.check.ok !== false,
          js.dangerous.length > 0 ? `\`dangerouslySetInnerHTML\` : ${where(js.dangerous)}.` : js.domManipulation.length > 0 ? `Manipulation du DOM : ${js.domManipulation.slice(0, 2).map((m) => `${m.what} (${m.file} l.${m.line})`).join(', ')}.` : r.injection.check.hint,
        ),
        check('npm run lint sans erreur', Boolean(b.lint && b.lint.ok) && js.eslintDisable.length === 0, !b.lint ? 'Lint non exécuté (installation impossible).' : b.lint.ok ? `Règles désactivées avec \`eslint-disable\` dans : ${js.eslintDisable.join(', ')}.` : b.lint.hint),
        check(
          'Git : 15 commits sur 6 jours, explicites, sans node_modules',
          g.count >= 15 && g.days >= 6 && g.explicitRatio >= 0.8 && g.junk.length === 0,
          g.junk.length > 0 ? `\`${g.junk.join('`, `')}\` est commité : \`git rm -r --cached ${g.junk[0]}\` et garde-le dans .gitignore.` : g.count < 15 || g.days < 6 ? `${g.count} commit(s) sur ${g.days} jour(s) : au moins 15 commits sur 6 jours attendus.` : `Messages trop vagues : ${g.vague.map((v) => `« ${v} »`).join(', ')}.`,
        ),
        // Hors ligne (KADEA_OFFLINE) ou Pages injoignable : seul le build est mesuré.
        r.pages.ok === null
          ? check('Application construite', buildOk, b.build ? b.build.hint : 'Build non exécuté (installation impossible).')
          : check('Application construite et en ligne', r.pages.ok && buildOk, buildOk ? r.pages.hint : (b.build || {}).hint || 'Build non exécuté.'),
        check('README complet (dont « Du JavaScript vanilla à React »)', r.readme.ok && r.projet.vanilla.ok, firstFail(r.readme.checks) || r.projet.vanilla.hint),
      ];
      const proofs = elements.map((c, i) => proof([2, 2, 1, 2, 2, 2][i], c));
      const faibles = elements.filter((c) => c.ok === false).map((c) => c.label);
      const caps = [];
      if (r.injection.check.ok === false || js.dangerous.length > 0) caps.push({ max: 0, reason: 'faille d\'injection' });
      if (r.pages.ok === false || !buildOk) caps.push({ max: 0, reason: buildOk ? 'application pas en ligne' : 'le build échoue' });
      if (g.count <= 1) caps.push({ max: 0, reason: 'tout le code en un seul commit' });
      if (faibles.length >= 2) caps.push({ max: 1, reason: `éléments faibles : ${faibles.join(', ')}` });
      if (faibles.length === 1) caps.push({ max: 2, reason: `élément faible : ${faibles[0]}` });
      return { proofs, caps, detail: `${g.count} commits · ${g.days} jours · lint ${b.lint && b.lint.ok ? '✅' : '❌'} · console ${r.consoleAll.length} message(s) · la démo orale est évaluée par le coach` };
    },
  },
];

const scoreRubric = (r) =>
  CRITERIA.map((criterion) => {
    if (criterion.direct) {
      const d = criterion.direct(r);
      return { name: criterion.name, points: d.points, level: LEVELS[d.points], percent: Math.round(d.ratio * 100), feedback: criterion.texts[d.points], detail: d.detail, failed: [] };
    }
    const { proofs, caps, detail } = criterion.score(r);
    const ratio = weighted(proofs);
    const cap = caps.reduce((min, c) => (c.max < min.max ? c : min), { max: 3 });
    const points = Math.min(toLevel(ratio), cap.max);
    return {
      name: criterion.name,
      points,
      level: LEVELS[points],
      percent: Math.round(ratio * 100),
      feedback: criterion.texts[points],
      detail: cap.max < 3 && cap.max < toLevel(ratio) ? `${detail} · plafonné à ${cap.max} : ${cap.reason}` : detail,
      failed: proofs.filter((p) => p.ok === false).map((p) => p.hint),
    };
  });

// Note sur 20 = total sur 18 × 10 ÷ 9 ; compétence C3 validée à partir de 12/18 sans aucun critère à 0.
const summarize = (rubric) => {
  const total = rubric.reduce((sum, c) => sum + c.points, 0);
  const sur20 = Math.round(((total * 10) / 9) * 10) / 10;
  let niveau = LEVELS[0];
  if (total >= 16) niveau = LEVELS[3];
  else if (total >= 12) niveau = LEVELS[2];
  else if (total >= 7) niveau = LEVELS[1];
  const zero = rubric.filter((c) => c.points === 0);
  return { total, sur20, niveau, validee: total >= 12 && zero.length === 0, zero: zero.map((c) => c.name) };
};

module.exports = { scoreRubric, summarize, CRITERIA, LEVELS };
