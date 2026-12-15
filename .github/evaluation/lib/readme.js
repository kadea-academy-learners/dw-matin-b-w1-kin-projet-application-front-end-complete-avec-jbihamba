'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { check } = require('./rules');

// Phrase présente uniquement dans le README fourni par le template.
const TEMPLATE_MARKER = '<!-- README DU TEMPLATE -->';

// Sections imposées par le contrat (section 9). `body` : longueur minimale du texte de la section.
const SECTIONS = [
  { label: 'Présentation (nom, produit qui l\'inspire)', regex: /pr[ée]sentation|description|à propos|fonctionnalit|application/i },
  { label: 'Lancer le projet (deux terminaux)', regex: /lancer|install|d[ée]marr|utilis|ex[ée]cut/i, contains: /npm run api/, containsHint: 'la commande `npm run api` (le deuxième terminal) n\'apparaît pas' },
  { label: 'Pages et adresses', regex: /pages?|adresses?|routes?|navigation/i },
  { label: 'API : ressources et requêtes', regex: /\bapi\b|ressources?|requ[êe]tes?|json-server/i },
  { label: 'Du module 7 au module 8', regex: /module\s*7.*module\s*8|m7.*m8/i, body: 300 },
  { label: 'Ce que j\'ai fait avec l\'IA', regex: /\bIA\b|intelligence artificielle|\bAI\b/i, body: 150 },
  { label: 'Ce qui fonctionne, ce qui reste à améliorer', regex: /fonctionne|am[ée]lior|limites?|reste|bilan/i },
];

// Texte d'une section : de son titre jusqu'au titre suivant de même niveau ou plus haut.
const sectionBody = (lines, start) => {
  const level = lines[start].match(/^#+/)[0].length;
  const after = lines.slice(start + 1);
  const end = after.findIndex((l) => new RegExp(`^#{1,${level}}\\s`).test(l));
  return (end === -1 ? after : after.slice(0, end)).join('\n').trim();
};

const checkReadme = (root) => {
  const file = path.join(root, 'README.md');
  if (!fs.existsSync(file)) return { checks: [check('README.md présent', false, '`README.md` est introuvable.')], ok: false };
  const md = fs.readFileSync(file, 'utf8');
  if (md.includes(TEMPLATE_MARKER)) {
    return { checks: [check('README personnalisé', false, 'Le README est encore celui du template : présente TON application.')], ok: false };
  }
  const lines = md.split('\n');
  const headings = lines.map((l, i) => ({ l, i })).filter(({ l }) => /^#{1,4}\s+\S/.test(l));
  const checks = [check('Contenu suffisant', md.trim().length >= 800, `README trop court (${md.trim().length} caractères) : au moins 800 caractères attendus.`)];
  SECTIONS.forEach((s) => {
    const found = headings.find(({ l }) => s.regex.test(l.replace(/^#+\s*/, '')));
    if (!found) {
      checks.push(check(s.label, false, `Section « ${s.label} » absente du README.`));
      return;
    }
    const body = sectionBody(lines, found.i);
    if (s.body && body.length < s.body) {
      checks.push(check(s.label, false, `La section « ${s.label} » est trop courte (${body.length} caractères, ${s.body} attendus) : explique ce que tu as fait et pourquoi.`));
      return;
    }
    if (s.contains && !s.contains.test(md)) {
      checks.push(check(s.label, false, `Section « ${s.label} » : ${s.containsHint}.`));
      return;
    }
    checks.push(check(s.label, true));
  });
  return { checks, ok: checks.every((c) => c.ok) };
};

module.exports = { checkReadme, TEMPLATE_MARKER };
