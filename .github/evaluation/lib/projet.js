'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { check } = require('./rules');

// Sujets du brief : identifiant (projet.json, clé localStorage) → fiche et marque d'origine à ne pas copier.
const SUJETS = {
  notes: { fiche: 'fiches/1-notes.md', titre: 'Notes, comme Google Keep', marque: /\b(google|keep)\b/i },
  contacts: { fiche: 'fiches/2-contacts.md', titre: 'Contacts, comme Google Contacts', marque: /\bgoogle\b/i },
  tableau: { fiche: 'fiches/3-tableau.md', titre: 'Tableau de projet, comme Trello', marque: /\btrello\b/i },
  social: { fiche: 'fiches/4-social.md', titre: 'Réseau social, comme X', marque: /^(x|twitter)$|\btwitter\b/i },
  messagerie: { fiche: 'fiches/5-messagerie.md', titre: 'Messagerie, comme WhatsApp Web', marque: /\bwhats\s?app\b/i },
  streaming: { fiche: 'fiches/6-streaming.md', titre: 'Streaming, comme Netflix', marque: /\bnetflix\b/i },
};

// Fichiers imposés par le contrat technique du module 8 (section 1).
const FICHIERS = ['db.json', 'package.json', 'package-lock.json', 'vite.config.js', 'eslint.config.js', 'index.html', 'EXPLICATIONS.md', 'projet.json', 'README.md', 'src/main.jsx', 'src/App.jsx', 'src/api.js', 'src/donnees.js'];

const loadProjet = (root) => {
  const file = path.join(root, 'projet.json');
  const result = { ok: false, data: {}, sujet: null, checks: [] };
  if (!fs.existsSync(file)) {
    result.checks.push(check('projet.json présent', false, '`projet.json` est introuvable à la racine du dépôt.'));
    return result;
  }
  try {
    result.data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    result.checks.push(check('projet.json valide', false, `\`projet.json\` n'est pas un JSON valide : ${e.message}.`));
    return result;
  }
  const d = result.data;
  const sujet = String(d.sujet || '').trim().toLowerCase();
  result.checks.push(
    check(
      'Sujet reconnu',
      Boolean(SUJETS[sujet]),
      `\`sujet\` vaut ${JSON.stringify(d.sujet)} : choisis parmi ${Object.keys(SUJETS).map((s) => `\`${s}\``).join(', ')}.`,
    ),
  );
  const nom = String(d.nom || '').trim();
  result.checks.push(check('Nom de l\'application', nom.length >= 2, '`nom` est vide : donne un nom à ton application.'));
  if (SUJETS[sujet] && nom) {
    result.checks.push(
      check('Nom propre (pas la marque d\'origine)', !SUJETS[sujet].marque.test(nom), `« ${nom} » reprend la marque du produit d'origine : ton application porte son propre nom.`),
    );
  }
  result.sujet = SUJETS[sujet] ? sujet : null;
  result.nom = nom;
  result.ok = result.checks.every((c) => c.ok);
  return result;
};

const jsxIn = (root, dir) => {
  const full = path.join(root, dir);
  return fs.existsSync(full) ? fs.readdirSync(full).filter((f) => /\.jsx?$/.test(f)) : [];
};

const checkFiles = (root) => {
  const files = FICHIERS.map((f) => check(`\`${f}\``, fs.existsSync(path.join(root, f)), `\`${f}\` est introuvable : respecte l'arborescence du contrat (section 1).`));
  const pages = jsxIn(root, 'src/pages').filter((f) => /\.jsx$/.test(f));
  const components = jsxIn(root, 'src/components').filter((f) => /\.jsx$/.test(f));
  const contexte = jsxIn(root, 'src/contexte');
  return {
    pages,
    checks: [
      ...files,
      check('`src/pages/`', pages.length >= 4, `${pages.length} page(s) dans \`src/pages/\` : au moins 4 attendues, une par fichier.`),
      check('`src/components/`', components.length > 0, 'Aucun fichier `.jsx` dans `src/components/` : un composant par fichier.'),
      check('`src/contexte/`', contexte.length > 0, '`src/contexte/` est vide ou absent : le contexte, son fournisseur et son hook y vivent.'),
    ],
  };
};

module.exports = { SUJETS, FICHIERS, loadProjet, checkFiles };
