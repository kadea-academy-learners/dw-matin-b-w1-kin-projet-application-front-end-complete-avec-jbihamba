'use strict';

const { check } = require('./rules');

// Structure de la page rendue par React (le JSX produit le HTML : on l'inspecte après le rendu).
const semantics = async (page) => {
  const facts = await page.evaluate(() => {
    const describe = (el) => `<${el.tagName.toLowerCase()}${el.name ? ` name="${el.name}"` : ''}${el.id ? ` id="${el.id}"` : ''}>`;
    const fields = [...document.querySelectorAll('input, select, textarea')].filter((el) => !['hidden', 'submit', 'button', 'reset', 'image'].includes(el.type));
    const unlabeled = fields.filter((el) => !(el.labels && el.labels.length > 0) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'));
    const header = document.querySelector('header');
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
    return {
      header: Boolean(header),
      nav: Boolean(document.querySelector('nav')),
      main: document.querySelectorAll('main').length === 1,
      footer: Boolean(document.querySelector('footer')),
      h1: document.querySelectorAll('h1').length,
      lang: document.documentElement.lang,
      title: document.title.trim(),
      fields: fields.length,
      unlabeled: unlabeled.map(describe),
      duplicateIds: [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))],
      logo: Boolean(header && header.querySelector('img, svg, [class*="logo" i], [data-test="logo"]')),
      bodyText: document.body.innerText.trim().length,
    };
  });
  const checks = [
    check('`<header>`', facts.header, 'Aucune balise `<header>` dans le JSX.'),
    check('`<nav>`', facts.nav, 'Aucune balise `<nav>` pour la navigation.'),
    check('Un seul `<main>`', facts.main, 'Il faut exactement une balise `<main>`.'),
    check('`<footer>`', facts.footer, 'Aucune balise `<footer>`.'),
    check('Un seul `<h1>`', facts.h1 === 1, `${facts.h1} balise(s) \`<h1>\` : il en faut une seule.`),
    check('`lang` et `<title>`', Boolean(facts.lang) && facts.title.length > 0, '`<html lang="fr">` et un `<title>` sont attendus dans index.html.'),
    check('Identifiants uniques', facts.duplicateIds.length === 0, `id en double : ${facts.duplicateIds.slice(0, 3).map((i) => `\`${i}\``).join(', ')} → dans un composant réutilisé, génère-les avec \`useId()\`.`),
  ];
  const labels = check(
    'Un label par champ',
    facts.fields > 0 && facts.unlabeled.length === 0,
    facts.fields === 0 ? 'Aucun champ de formulaire affiché.' : `Champ(s) sans label : ${facts.unlabeled.slice(0, 4).join(', ')} → ajoute \`<label htmlFor="…">\`.`,
  );
  return { facts, checks, labels };
};

module.exports = { semantics };
