'use strict';

/**
 * Arbre des composants affiché par les React DevTools, lu dans la page (build de développement, non minifié) :
 * on part du conteneur créé par createRoot() et on parcourt les fibres child / sibling.
 */
const reactTree = async (page) =>
  page.evaluate(() => {
    const container = document.getElementById('root') || document.body.firstElementChild;
    const key = container && Object.keys(container).find((k) => k.startsWith('__reactContainer$'));
    if (!key) return { react: false, components: [], strictMode: false, depth: 0 };
    const counts = {};
    let strictMode = false;
    let depth = 0;
    const nameOf = (type) => {
      if (typeof type === 'function') return type.displayName || type.name || '';
      if (type && typeof type === 'object') return nameOf(type.type || type.render);
      return '';
    };
    const visit = (fiber, level) => {
      let f = fiber;
      while (f) {
        if (f.mode & 0b1000 || (f.type && String(f.type) === 'Symbol(react.strict_mode)')) strictMode = true;
        const name = nameOf(f.type);
        if (/^[A-Z]/.test(name)) {
          counts[name] = (counts[name] || 0) + 1;
          depth = Math.max(depth, level);
        }
        if (f.child) visit(f.child, /^[A-Z]/.test(name) ? level + 1 : level);
        f = f.sibling;
      }
    };
    // La fibre posée sur le conteneur est la racine initiale : l'arbre à jour est dans stateNode.current.
    const hostRoot = container[key].stateNode ? container[key].stateNode.current : container[key];
    visit(hostRoot.child, 1);
    return { react: true, components: Object.entries(counts).map(([name, count]) => ({ name, count })), strictMode, depth };
  });

module.exports = { reactTree };
