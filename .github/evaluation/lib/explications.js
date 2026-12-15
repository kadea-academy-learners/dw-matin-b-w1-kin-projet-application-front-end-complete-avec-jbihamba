'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Les quatre notions du barème, plus la section « Autres ».
const NOTIONS = [
  { id: 'routage', titre: 'Routage et navigation', regex: /rout|navigation/i },
  { id: 'api', titre: 'API et effets', regex: /\bapi\b|effet/i },
  { id: 'formulaires', titre: 'Formulaires et envoi', regex: /formulaire|envoi/i },
  { id: 'contexte', titre: 'État partagé', regex: /partag|contexte/i },
  { id: 'autres', titre: 'Autres composants et fonctions', regex: /autre/i },
];

// Rubriques d'une fiche (contrat, section 8). min : nombre de caractères attendus.
const RUBRIQUES = [
// L'évaluation vérifie qu'une rubrique est remplie ; le coach juge si l'explication est juste.
  { id: 'role', label: 'Rôle', regex: /^r[ôo]le$/i, min: 8 },
  { id: 'parametres', label: 'Paramètres', regex: /^param[èe]tres?$/i, min: 4 },
  { id: 'renvoie', label: 'Ce qu\'elle renvoie', regex: /^ce qu.?(elles?|ils?) renvoi(e|ent)$|^retour$/i, min: 4 },
  { id: 'pourquoi', label: 'Pourquoi ce choix', regex: /^pourquoi ce choix$/i, min: 12 },
  { id: 'enleve', label: 'Si je l\'enlève', regex: /^si je l.?enl[èe]ve$/i, min: 8 },
  { id: 'questions', label: 'Mes questions', regex: /^mes questions$/i, min: 3 },
];

const IGNORE = /^(NomDuComposant|NomDeLaFonction|nomDeLaFonction)$/;

/**
 * Lit EXPLICATIONS.md : sections ## (notions), fiches ### (nom exact en premier mot), rubriques **Label :**.
 */
const parseExplications = (md) => {
  const fiches = [];
  let notion = null;
  let current = null;
  let exemple = false;
  const flush = () => {
    if (current) fiches.push(current);
    current = null;
  };
  md.split('\n').forEach((raw) => {
    const line = raw.replace(/\r$/, '');
    const h2 = line.match(/^##\s+(.*)$/);
    if (h2) {
      flush();
      exemple = /exemple/i.test(h2[1]);
      const n = NOTIONS.find((x) => x.regex.test(h2[1]));
      notion = n ? n.id : null;
      return;
    }
    const h3 = line.match(/^###\s+(.*)$/);
    if (h3) {
      flush();
      // Noms avant le tiret : « ### lireContacts, lireContact — src/api.js » couvre les deux fonctions.
      const avant = h3[1].replace(/[`*]/g, '').split(/\s+[—–-]\s+|\s*\(/)[0];
      const names = (avant.match(/[A-Za-z_$][\w$]*/g) || []).filter((n) => !/^(et|and)$/i.test(n));
      const name = names[0] || '';
      if (exemple || /\(exemple\)/i.test(h3[1]) || IGNORE.test(name) || !name) return;
      current = { name, names, titre: h3[1].trim(), notion, texte: {} };
      return;
    }
    if (!current) return;
    // **Rôle :** texte…  ou  - **Rôle** : texte…  (le texte peut continuer sur les lignes suivantes)
    const r = line.match(/^\s*(?:[-*+]\s+)?\*\*([^*]+?)\s*:?\s*\*\*\s*:?\s*(.*)$/);
    const rubrique = r && RUBRIQUES.find((x) => x.regex.test(r[1].replace(/\s*:\s*$/, '').trim()));
    if (rubrique) {
      current.last = rubrique.id;
      current.texte[rubrique.id] = r[2].trim();
    } else if (current.last && line.trim() && !/^---+$/.test(line.trim())) {
      current.texte[current.last] += ` ${line.trim()}`;
    }
  });
  flush();
  return fiches.map((f) => {
    const manquantes = RUBRIQUES.filter((x) => (f.texte[x.id] || '').replace(/[….\s]+$/, '').trim().length < x.min).map((x) => x.label);
    return { name: f.name, names: f.names, titre: f.titre, notion: f.notion, complete: manquantes.length === 0, manquantes };
  });
};

/**
 * Couverture : chaque fonction et chaque composant de premier niveau de src/ doit avoir sa fiche complète.
 * js : résultat d'analyzeProject (topNames par fichier).
 */
const checkExplications = (root, js) => {
  const file = path.join(root, 'EXPLICATIONS.md');
  const attendus = js.files
    .filter((f) => f.file !== 'src/main.jsx')
    .flatMap((f) => f.topNames.map((t) => ({ name: t.name, file: f.file })));
  const r = { exists: fs.existsSync(file), attendus: attendus.length, fiches: [], manquantes: [], incompletes: [], parNotion: {}, couverture: 0, horsSection: 0 };
  NOTIONS.forEach((n) => {
    r.parNotion[n.id] = { titre: n.titre, fiches: 0, completes: 0 };
  });
  if (!r.exists) {
    r.manquantes = attendus;
    return r;
  }
  const fiches = parseExplications(fs.readFileSync(file, 'utf8'));
  r.fiches = fiches;
  const byName = new Map();
  fiches.forEach((f) => {
    f.names.forEach((n) => {
      if (!byName.has(n) || f.complete) byName.set(n, f);
    });
    if (f.notion && r.parNotion[f.notion]) {
      r.parNotion[f.notion].fiches += 1;
      if (f.complete) r.parNotion[f.notion].completes += 1;
    } else r.horsSection += 1;
  });
  r.manquantes = attendus.filter((a) => !byName.has(a.name));
  r.incompletes = attendus
    .filter((a) => byName.has(a.name) && !byName.get(a.name).complete)
    .map((a) => ({ ...a, manquantes: byName.get(a.name).manquantes }));
  const completes = attendus.filter((a) => byName.has(a.name) && byName.get(a.name).complete).length;
  r.completes = completes;
  r.couverture = attendus.length === 0 ? 0 : Math.round((completes / attendus.length) * 100);
  return r;
};

module.exports = { checkExplications, parseExplications, NOTIONS, RUBRIQUES };
