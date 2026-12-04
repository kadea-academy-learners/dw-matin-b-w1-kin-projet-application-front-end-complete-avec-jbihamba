'use strict';

const fs = require('node:fs');
const path = require('node:path');

const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\([^)]*\)/gi;
const SPACING = /(?<![\w.-])\d*\.?\d+(?:px|rem|em)\b/g;

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// Corps des blocs :root et @theme (définitions de variables), retirés du reste pour compter les valeurs en dur.
const splitTokens = (css) => {
  const roots = [];
  const rest = css.replace(/(?::root|@theme(?:\s+[\w-]+)?)\s*\{([^}]*)\}/g, (m, body) => {
    roots.push(body);
    return '';
  });
  return { roots: roots.join('\n'), rest };
};

const repeated = (values, min) => {
  const counts = values.map((v) => v.toLowerCase()).reduce((acc, v) => ({ ...acc, [v]: (acc[v] || 0) + 1 }), {});
  return Object.entries(counts)
    .filter(([, n]) => n >= min)
    .sort((a, b) => b[1] - a[1])
    .map(([value, n]) => ({ value, n }));
};

const listCss = (root) => {
  const src = path.join(root, 'src');
  if (!fs.existsSync(src)) return [];
  const out = [];
  const visit = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) visit(p);
      else if (/\.css$/.test(e.name)) out.push(p);
    });
  visit(src);
  return out;
};

/**
 * CSS classique (fichiers .css de src/) et/ou Tailwind CSS (classes des attributs className).
 * classNames : textes bruts des attributs className relevés par l'analyse statique.
 */
const analyzeCss = (root, classNames = []) => {
  const files = listCss(root);
  const css = stripComments(files.map((f) => fs.readFileSync(f, 'utf8')).join('\n'));
  const classes = classNames.join(' ');
  const tailwind = /@import\s+["']tailwindcss["']|@tailwind\s+(base|utilities)/.test(css);
  const { roots, rest } = splitTokens(css);
  const variables = (roots.match(/--[\w-]+\s*:/g) || []).length;
  const themeTokens = ((css.match(/@theme(?:\s+[\w-]+)?\s*\{[^}]*\}/g) || []).join('\n').match(/--[\w-]+\s*:/g) || []).length;
  const varUses = (css.match(/var\(--[\w-]+/g) || []).length;
  // Classes Tailwind avec une valeur arbitraire : bg-[#e50914], p-[13px]…
  const arbitrary = tailwind ? classes.match(/[\w-]+-\[[^\]\s]+\]/g) || [] : [];
  const arbitraryColors = arbitrary.map((c) => (c.match(/\[([^\]]+)\]/) || [])[1]).filter((v) => /^(#|rgb|hsl|oklch)/i.test(v));
  const tw = (re) => tailwind && re.test(classes);
  const cssColors = rest.replace(/@media\s*\(prefers-color-scheme[^{]*\{[\s\S]*?\}\s*\}/g, '').match(COLOR) || [];
  return {
    exists: files.length > 0,
    files: files.map((f) => path.relative(root, f)),
    tailwind,
    size: css.replace(/@import[^;]+;/g, '').trim().length + (tailwind ? classes.length : 0),
    variables,
    themeTokens,
    varUses,
    // Avec Tailwind, les jetons de @theme (utilisés via bg-marque, text-marque…) jouent le rôle des variables CSS.
    tokensOk: (variables >= 5 && varUses >= 10) || (tailwind && themeTokens >= 3),
    repeatedColors: [...repeated(cssColors, 3), ...repeated(arbitraryColors, 3)],
    arbitrary: arbitrary.length,
    hover: /:hover\b/.test(css) || tw(/(^|[\s"'`:])hover:/),
    focus: /:focus(-visible|-within)?\b/.test(css) || tw(/(^|[\s"'`:])focus(-visible|-within)?:/),
    active: /:active\b/.test(css) || tw(/(^|[\s"'`:])active:/),
    transition: /\btransition\s*:|\btransition-property\s*:|\banimation\s*:/.test(css) || tw(/(^|[\s"'`:])(transition|animate-)/),
    grid: /display\s*:\s*(inline-)?grid\b/.test(css) || tw(/(^|[\s"'`:])(inline-)?grid(?=[\s"'`]|$)/),
    flex: /display\s*:\s*(inline-)?flex\b/.test(css) || tw(/(^|[\s"'`:])(inline-)?flex(?=[\s"'`]|$)/),
    media: (css.match(/@media\b/g) || []).length + (tailwind ? (classes.match(/(^|[\s"'`])(sm|md|lg|xl|2xl):/g) || []).length : 0),
  };
};

module.exports = { analyzeCss };
