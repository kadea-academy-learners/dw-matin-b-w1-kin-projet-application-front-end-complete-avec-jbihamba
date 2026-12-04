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

// Fichiers imposés par le contrat technique.
const FICHIERS = ['index.html', 'package.json', 'package-lock.json', 'vite.config.js', 'eslint.config.js', 'src/main.jsx', 'src/App.jsx', 'src/donnees.js', 'src/stockage.js', 'README.md', 'projet.json'];

const PAGES_URL = /^https:\/\/[a-z0-9-]+\.github\.io\/[^\s]*$/i;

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
  result.checks.push(
    check('Adresse GitHub Pages', PAGES_URL.test(String(d.pages || '')), '`pages` doit être l\'adresse GitHub Pages de ton application (https://pseudo.github.io/depot/).'),
  );
  result.vanilla = check(
    'Lien vers la version vanilla',
    /^https:\/\/(github\.com\/[\w.-]+\/[\w.-]+|[\w-]+\.github\.io\/)/i.test(String(d.vanilla || '')),
    '`vanilla` doit être l\'adresse de ton projet du module 6 (dépôt GitHub ou GitHub Pages) pour la comparaison.',
  );
  result.sujet = SUJETS[sujet] ? sujet : null;
  result.nom = nom;
  result.ok = result.checks.every((c) => c.ok);
  return result;
};

const checkFiles = (root) => {
  const files = FICHIERS.map((f) => check(`\`${f}\``, fs.existsSync(path.join(root, f)), `\`${f}\` est introuvable : respecte l'arborescence du contrat.`));
  const dir = path.join(root, 'src', 'components');
  const components = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.jsx$/.test(f)) : [];
  return {
    checks: [...files, check('`src/components/`', components.length > 0, 'Aucun fichier `.jsx` dans `src/components/` : un composant par fichier.')],
  };
};

module.exports = { SUJETS, FICHIERS, loadProjet, checkFiles };
