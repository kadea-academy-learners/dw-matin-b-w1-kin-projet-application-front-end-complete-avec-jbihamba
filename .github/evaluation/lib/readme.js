'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { check } = require('./rules');

// Phrase présente uniquement dans le README fourni par le template.
const TEMPLATE_MARKER = '<!-- README DU TEMPLATE -->';

const SECTIONS = [
  { label: 'Présentation / fonctionnalités', regex: /fonctionnalit|pr[ée]sentation|description|à propos/i },
  { label: 'Captures d\'écran', regex: /captur|aper[çc]u|screenshot/i },
  { label: 'Utilisation / installation', regex: /utilis|install|lancer|d[ée]marr/i },
  { label: 'Choix techniques / composants', regex: /technique|technolog|structure|architecture|choix|composant/i },
  { label: 'Du JavaScript vanilla à React', regex: /vanilla.*react|react.*vanilla/i },
];

const checkReadme = (root, projet) => {
  const file = path.join(root, 'README.md');
  if (!fs.existsSync(file)) return { checks: [check('README.md présent', false, '`README.md` est introuvable.')], ok: false };
  const md = fs.readFileSync(file, 'utf8');
  if (md.includes(TEMPLATE_MARKER)) {
    return { checks: [check('README personnalisé', false, 'Le README est encore celui du template : présente TON application.')], ok: false };
  }
  const headings = md.split('\n').filter((l) => /^#{1,3}\s+\S/.test(l));
  const images = [...md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?[^)]*\)|<img\s[^>]*src=["']([^"']+)["']/gi)].map((m) => m[1] || m[2]);
  const localImages = images.filter((src) => !/^https?:/i.test(src));
  const missingImages = localImages.filter((src) => !fs.existsSync(path.join(root, decodeURIComponent(src.split('#')[0]))));
  const pages = String((projet && projet.pages) || '').replace(/\/$/, '');
  const demo = String((projet && projet.demo) || '');
  const checks = [
    check('Contenu suffisant', md.trim().length >= 800, `README trop court (${md.trim().length} caractères) : au moins 800 caractères attendus.`),
    ...SECTIONS.map((s) => check(s.label, headings.some((h) => s.regex.test(h)), `Section « ${s.label} » absente du README.`)),
    check('Captures d\'écran', images.length >= 1 && missingImages.length === 0, images.length === 0 ? 'Aucune capture d\'écran dans le README.' : `Image(s) introuvable(s) : ${missingImages.join(', ')}.`),
    check('Lien GitHub Pages', (pages && md.includes(pages)) || /https:\/\/[\w-]+\.github\.io\//i.test(md), 'Le lien vers ton application en ligne (GitHub Pages) est absent du README.'),
    check('Lien de la démo', (demo && md.includes(demo)) || /d[ée]mo/i.test(md.replace(/^#.*$/gm, '')), 'Le lien de la démo est absent du README.'),
  ];
  // La partie « Du JavaScript vanilla à React » compare vraiment les deux versions (au moins 400 caractères).
  const start = md.split('\n').findIndex((l) => /^#{1,3}\s+.*(vanilla.*react|react.*vanilla)/i.test(l));
  if (start >= 0) {
    const level = md.split('\n')[start].match(/^#+/)[0].length;
    const after = md.split('\n').slice(start + 1);
    const end = after.findIndex((l) => new RegExp(`^#{1,${level}}\\s`).test(l));
    const body = (end === -1 ? after : after.slice(0, end)).join('\n').trim();
    checks.push(check('Comparaison vanilla / React développée', body.length >= 400, `La partie « Du JavaScript vanilla à React » est trop courte (${body.length} caractères, 400 attendus) : compare l'affichage, les événements, l'état et la persistance des deux versions.`));
  }
  return { checks, ok: checks.every((c) => c.ok) };
};

module.exports = { checkReadme, TEMPLATE_MARKER };
