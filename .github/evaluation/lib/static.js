'use strict';

const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
const jsx = require('acorn-jsx');
const walk = require('acorn-walk');

const Parser = acorn.Parser.extend(jsx());

// acorn-walk ne connaît pas les nœuds JSX : on lui apprend à les parcourir.
const base = { ...walk.base };
const skipNode = () => {};
Object.assign(base, {
  JSXElement: (n, st, c) => {
    c(n.openingElement, st);
    n.children.forEach((ch) => c(ch, st));
    if (n.closingElement) c(n.closingElement, st);
  },
  JSXFragment: (n, st, c) => n.children.forEach((ch) => c(ch, st)),
  JSXOpeningElement: (n, st, c) => {
    c(n.name, st);
    n.attributes.forEach((a) => c(a, st));
  },
  JSXAttribute: (n, st, c) => {
    if (n.value) c(n.value, st);
  },
  JSXSpreadAttribute: (n, st, c) => c(n.argument, st, 'Expression'),
  JSXExpressionContainer: (n, st, c) => c(n.expression, st, n.expression.type === 'JSXEmptyExpression' ? undefined : 'Expression'),
  JSXSpreadChild: (n, st, c) => c(n.expression, st, 'Expression'),
  JSXMemberExpression: (n, st, c) => {
    c(n.object, st);
    c(n.property, st);
  },
  JSXClosingElement: skipNode,
  JSXOpeningFragment: skipNode,
  JSXClosingFragment: skipNode,
  JSXEmptyExpression: skipNode,
  JSXText: skipNode,
  JSXIdentifier: skipNode,
  JSXNamespacedName: skipNode,
});
const full = (node, cb) => walk.full(node, cb, base);
const fullAncestor = (node, cb) => walk.fullAncestor(node, (n, st, ancestors) => cb(n, ancestors), base);
const recursive = (node, funcs) => walk.recursive(node, null, funcs, base);

const ARRAY_METHODS = ['find', 'filter', 'map', 'some', 'sort', 'reduce'];
const CALLBACK_METHODS = [...ARRAY_METHODS, 'findIndex', 'every', 'flatMap', 'toSorted'];
const DATA_METHODS = ['filter', 'find', 'some', 'every', 'reduce', 'sort', 'toSorted', 'findIndex'];
const DOM_GLOBALS = ['document', 'window', 'localStorage', 'sessionStorage', 'alert', 'confirm', 'prompt'];
// Manipulation du DOM à la main : React s'en charge à partir de l'état.
const DOM_CALLS = ['querySelector', 'querySelectorAll', 'getElementById', 'getElementsByClassName', 'getElementsByTagName', 'createElement', 'appendChild', 'removeChild', 'insertBefore', 'replaceChildren', 'insertAdjacentHTML', 'insertAdjacentElement', 'setAttribute', 'removeAttribute'];
const DOM_PROPS = ['innerHTML', 'outerHTML', 'textContent', 'innerText', 'className', 'classList', 'hidden'];
const MUTATING = ['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin'];

const isPascal = (name) => /^[A-Z][A-Za-z0-9]*$/.test(name || '');
const isFunctionNode = (n) => Boolean(n) && ['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration'].includes(n.type);
const isStringNode = (n) => (n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral';

const parse = (code) => {
  try {
    return { ast: Parser.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowHashBang: true }) };
  } catch (e) {
    return { error: `SyntaxError : ${e.message.replace(/\s*\(\d+:\d+\)$/, '')} (ligne ${e.loc ? e.loc.line : '?'})` };
  }
};

const containsJsx = (fn) => {
  let found = false;
  full(fn.body, (n) => {
    if (n.type === 'JSXElement' || n.type === 'JSXFragment') found = true;
  });
  return found;
};

const returnsSomething = (fn) => {
  if (fn.type === 'ArrowFunctionExpression' && fn.body.type !== 'BlockStatement') return true;
  let found = false;
  recursive(fn.body, {
    ReturnStatement: () => {
      found = true;
    },
    FunctionDeclaration: skipNode,
    FunctionExpression: skipNode,
    ArrowFunctionExpression: skipNode,
  });
  return found;
};

// Identifiant racine d'une expression membre : etat.notes[0].titre → etat.
const rootName = (node) => {
  let n = node;
  while (n && (n.type === 'MemberExpression' || n.type === 'ChainExpression')) n = n.type === 'ChainExpression' ? n.expression : n.object;
  return n && n.type === 'Identifier' ? n.name : null;
};

const patternNames = (p, out = []) => {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach((prop) => patternNames(prop.type === 'RestElement' ? prop.argument : prop.value, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach((e) => patternNames(e, out));
  else if (p.type === 'AssignmentPattern') patternNames(p.left, out);
  else if (p.type === 'RestElement') patternNames(p.argument, out);
  return out;
};

const calleeName = (node) => {
  if (!node || node.type !== 'CallExpression') return null;
  if (node.callee.type === 'Identifier') return node.callee.name;
  if (node.callee.type === 'MemberExpression' && !node.callee.computed) return node.callee.property.name;
  return null;
};
const isCall = (node, name) => calleeName(node) === name;

// Un tri qui ne modifie pas l'original : [...x].sort(), x.slice().sort(), x.toSorted(), structuredClone(x).sort().
const sortsCopy = (callee) => {
  const obj = callee.object;
  if (callee.property.name === 'toSorted') return true;
  if (obj.type === 'ArrayExpression') return true;
  return ['slice', 'concat', 'map', 'filter', 'toSorted', 'flat', 'structuredClone', 'from', 'values', 'entries', 'keys'].includes(calleeName(obj));
};

const jsxName = (n) => {
  if (!n) return '';
  if (n.type === 'JSXIdentifier') return n.name;
  if (n.type === 'JSXMemberExpression') return `${jsxName(n.object)}.${jsxName(n.property)}`;
  return '';
};

// Valeur littérale de l'attribut path d'une <Route> ('/contacts/:id'), sinon null.
const routePath = (pathAttr) => {
  if (!pathAttr || !pathAttr.value) return null;
  if (pathAttr.value.type === 'Literal') return String(pathAttr.value.value);
  const e = pathAttr.value.expression;
  if (e && e.type === 'Literal') return String(e.value);
  if (e && e.type === 'TemplateLiteral' && e.expressions.length === 0) return e.quasis[0].value.cooked;
  return null;
};

// Chemin complet d'une route imbriquée : ['/', 'contacts', ':id'] → '/contacts/:id'.
const joinPaths = (parts, index) => {
  if (parts.length === 0 && !index) return null;
  let out = '';
  parts.forEach((p) => {
    out = p.startsWith('/') ? p : `${out.replace(/\/$/, '')}/${p}`;
  });
  return out.replace(/\/+/g, '/') || '/';
};

const analyzeFile = (file, code) => {
  const parsed = parse(code);
  const facts = {
    file,
    lines: code.split('\n').length,
    syntaxError: parsed.error || null,
    eslintDisable: (code.match(/eslint-disable/g) || []).length,
    varCount: 0,
    looseEq: [],
    classicFunctions: [],
    concat: [],
    templates: 0,
    arrayMethods: new Set(),
    callbacksWithoutReturn: [],
    sortInPlace: [],
    sortCopy: 0,
    dataMethodCalls: [],
    letNeverReassigned: [],
    domGlobals: new Set(),
    imports: [],
    localStorage: 0,
    components: [],
    nestedComponents: [],
    jsxUsages: [],
    dangerous: [],
    domManipulation: [],
    useState: 0,
    useStateCharger: false,
    effectsSaving: 0,
    setStateInEffect: [],
    stateMutations: [],
    indexKeys: [],
    onSubmit: 0,
    preventDefault: 0,
    fields: [],
    classNames: [],
    hasJsx: false,
    // --- Module 8 ---
    routerImports: [],
    routerDom: false,
    jsxNames: new Set(),
    routes: [],
    internalHrefs: [],
    hooks: {},
    fetchCalls: [],
    urls: [],
    methods: new Set(),
    okChecks: 0,
    effects: [],
    byNameHandler: 0,
    validators: [],
    disabledExpr: 0,
    createContext: 0,
    contextVars: [],
    customHooks: [],
    providerJsx: [],
    apiImports: [],
    stockageImport: false,
    topLevelUrlConst: [],
    topNames: [],
    insideRouter: [],
    routerElement: false,
    effectsNoDeps: 0,
  };
  if (!parsed.ast) return facts;
  const ast = parsed.ast;
  const line = (n) => n.loc.start.line;

  // --- Imports et fonctions déclarées au premier niveau ------------------------------
  const topFns = [];
  const apiFns = new Set();
  ast.body.forEach((node) => {
    if (node.type === 'ImportDeclaration') {
      const src = node.source.value;
      facts.imports.push(src);
      if (src === 'react-router' || src === 'react-router-dom') {
        if (src === 'react-router-dom') facts.routerDom = true;
        node.specifiers.forEach((sp) => facts.routerImports.push(sp.imported ? sp.imported.name : sp.local.name));
      }
      if (/(^|\/)api(\.js)?$/.test(src) && src.startsWith('.')) {
        node.specifiers.forEach((sp) => {
          apiFns.add(sp.local.name);
          facts.apiImports.push(sp.local.name);
        });
      }
      if (/(^|\/)stockage(\.js)?$/.test(src) && src.startsWith('.')) facts.stockageImport = true;
    }
    const decl = (node.type === 'ExportNamedDeclaration' || node.type === 'ExportDefaultDeclaration') && node.declaration ? node.declaration : node;
    if (decl.type === 'VariableDeclaration') {
      decl.declarations.forEach((d) => {
        if (d.id.type !== 'Identifier') return;
        let init = d.init;
        if (init && init.type === 'CallExpression' && ['memo', 'forwardRef'].includes(calleeName(init))) [init] = init.arguments;
        if (isFunctionNode(init)) topFns.push({ name: d.id.name, fn: init });
      });
    }
    if (decl.type === 'FunctionDeclaration' && decl.id) topFns.push({ name: decl.id.name, fn: decl });
    if (decl.type === 'VariableDeclaration') {
      decl.declarations.forEach((d) => {
        if (d.id.type === 'Identifier' && d.init && isStringNode(d.init) && /https?:\/\//.test(code.slice(d.init.start, d.init.end))) facts.topLevelUrlConst.push(d.id.name);
      });
    }
  });
  facts.topNames = topFns.map(({ name, fn }) => ({ name, line: fn.loc.start.line, component: isPascal(name) && containsJsx(fn) }));
  topFns
    .filter(({ name }) => /^use[A-Z]/.test(name))
    .forEach(({ name, fn }) => {
      let ctx = false;
      full(fn.body, (n) => {
        if (isCall(n, 'useContext') || isCall(n, 'use')) ctx = true;
      });
      if (ctx) facts.customHooks.push({ name, line: fn.loc.start.line });
    });
  topFns.filter(({ name }) => /^valid/i.test(name)).forEach(({ name, fn }) => facts.validators.push({ name, line: fn.loc.start.line }));

  topFns
    .filter(({ name, fn }) => isPascal(name) && containsJsx(fn))
    .forEach(({ name, fn }) => {
      const param = fn.params[0];
      const propNames = param ? patternNames(param) : [];
      facts.components.push({
        name,
        line: fn.loc.start.line,
        lines: fn.loc.end.line - fn.loc.start.line + 1,
        destructured: !param || param.type === 'ObjectPattern',
        children: propNames.includes('children') || /\bprops\.children\b/.test(code.slice(fn.start, fn.end)),
        fn,
      });
    });

  // --- Variables d'état : const [x, setX] = useState(...) ------------------------------
  const stateVars = new Set();
  const setters = new Set();
  full(ast, (node) => {
    if (node.type === 'VariableDeclarator' && node.id.type === 'ArrayPattern' && isCall(node.init, 'useState')) {
      const [value, setter] = node.id.elements;
      if (value && value.type === 'Identifier') stateVars.add(value.name);
      if (setter && setter.type === 'Identifier') setters.add(setter.name);
    }
  });

  // Props de chaque composant : elles ne doivent jamais être modifiées.
  const propsOf = new Map(facts.components.map((c) => [c.fn, new Set(c.fn.params[0] ? patternNames(c.fn.params[0]) : [])]));
  const propsInScope = (ancestors) => new Set(ancestors.flatMap((a) => [...(propsOf.get(a) || [])]));

  const lets = new Map();
  const assigned = new Set();

  fullAncestor(ast, (node, ancestors) => {
    const parent = ancestors[ancestors.length - 2];
    switch (node.type) {
      case 'VariableDeclaration':
        if (node.kind === 'var') facts.varCount += 1;
        if (node.kind === 'let') {
          const inForInit = parent && ['ForStatement', 'ForOfStatement', 'ForInStatement'].includes(parent.type);
          node.declarations.forEach((d) => {
            if (d.id.type === 'Identifier' && d.init && !inForInit) lets.set(d.id.name, line(d));
          });
        }
        break;
      case 'AssignmentExpression': {
        if (node.left.type === 'Identifier') {
          assigned.add(node.left.name);
          if (propsInScope(ancestors).has(node.left.name)) facts.stateMutations.push({ line: line(node), what: `prop \`${node.left.name}\` réassignée`, props: true });
        } else if (node.left.type === 'MemberExpression') {
          const root = rootName(node.left);
          if (root && stateVars.has(root)) facts.stateMutations.push({ line: line(node), what: `\`${code.slice(node.left.start, node.left.end)} =\`` });
          if (root && propsInScope(ancestors).has(root)) facts.stateMutations.push({ line: line(node), what: `prop \`${code.slice(node.left.start, node.left.end)}\` modifiée`, props: true });
          const prop = !node.left.computed && node.left.property.name;
          const styleProp = node.left.object.type === 'MemberExpression' && !node.left.object.computed && node.left.object.property.name === 'style';
          if (DOM_PROPS.includes(prop) || styleProp) facts.domManipulation.push({ line: line(node), what: `\`.${styleProp ? 'style' : prop} =\`` });
        }
        break;
      }
      case 'UpdateExpression':
        if (node.argument.type === 'Identifier') assigned.add(node.argument.name);
        if (node.argument.type === 'MemberExpression' && stateVars.has(rootName(node.argument))) facts.stateMutations.push({ line: line(node), what: `\`${code.slice(node.start, node.end)}\`` });
        break;
      case 'UnaryExpression':
        if (node.operator === 'delete' && stateVars.has(rootName(node.argument))) facts.stateMutations.push({ line: line(node), what: `\`${code.slice(node.start, node.end)}\`` });
        break;
      case 'BinaryExpression':
        if (node.operator === '==' || node.operator === '!=') facts.looseEq.push({ op: node.operator, line: line(node) });
        if (node.operator === '+' && (isStringNode(node.left) || isStringNode(node.right)) && !(isStringNode(node.left) && isStringNode(node.right))) facts.concat.push({ line: line(node) });
        break;
      case 'TemplateLiteral':
        if (node.expressions.length > 0) facts.templates += 1;
        if (node.quasis.some((q) => /https?:\/\//.test(q.value.cooked || ''))) facts.urls.push({ line: line(node) });
        break;
      case 'Literal':
        if (typeof node.value === 'string' && /^https?:\/\/(localhost|127\.0\.0\.1)/.test(node.value)) facts.urls.push({ line: line(node) });
        break;
      case 'Property':
        if (!node.computed && node.key && (node.key.name === 'method' || node.key.value === 'method') && node.value.type === 'Literal' && typeof node.value.value === 'string') facts.methods.add(node.value.value.toUpperCase());
        if (node.computed && node.key.type === 'MemberExpression' && !node.key.computed && node.key.property.name === 'name') facts.byNameHandler += 1;
        if (node.computed && node.key.type === 'Identifier' && node.key.name === 'name') facts.byNameHandler += 1;
        break;
      case 'MemberExpression':
        if (!node.computed && node.property.type === 'Identifier' && node.property.name === 'ok') facts.okChecks += 1;
        break;
      case 'FunctionDeclaration':
      case 'FunctionExpression':
        if (!(parent && (parent.type === 'MethodDefinition' || (parent.type === 'Property' && parent.method)))) facts.classicFunctions.push({ name: node.id ? node.id.name : '(anonyme)', line: line(node) });
        break;
      case 'Identifier':
        if (DOM_GLOBALS.includes(node.name)) {
          const isProperty = parent && parent.type === 'MemberExpression' && parent.property === node && !parent.computed;
          const isKey = parent && parent.type === 'Property' && parent.key === node && !parent.computed;
          if (!isProperty && !isKey) facts.domGlobals.add(node.name);
        }
        if (node.name === 'localStorage') facts.localStorage += 1;
        break;
      case 'JSXElement':
      case 'JSXFragment':
        facts.hasJsx = true;
        break;
      case 'JSXOpeningElement': {
        const name = jsxName(node.name);
        const attrList = node.attributes.filter((a) => a.type === 'JSXAttribute');
        const attrs = attrList.map((a) => jsxName(a.name));
        const attr = (n) => attrList.find((a) => jsxName(a.name) === n);
        if (isPascal(name.split('.')[0])) {
          const signature = node.attributes.map((a) => code.slice(a.start, a.end)).sort().join(' ');
          const hasChildren = Boolean(parent && parent.children && parent.children.some((ch) => ch.type !== 'JSXText' || ch.value.trim()));
          facts.jsxUsages.push({ name, line: line(node), signature, hasChildren });
        }
        facts.jsxNames.add(name);
        if (name === 'BrowserRouter' || name === 'HashRouter' || name === 'RouterProvider') facts.routerElement = true;
        if (ancestors.some((a) => a !== parent && a.type === 'JSXElement' && ['BrowserRouter', 'HashRouter'].includes(jsxName(a.openingElement.name)))) facts.insideRouter.push(name);
        if (name === 'Route') {
          const pathAttr = attr('path');
          const value = routePath(pathAttr);
          const parents = ancestors
            .filter((a) => a !== parent && a.type === 'JSXElement' && jsxName(a.openingElement.name) === 'Route')
            .map((a) => routePath(a.openingElement.attributes.find((x) => x.type === 'JSXAttribute' && jsxName(x.name) === 'path')))
            .filter((v) => typeof v === 'string');
          const fullPath = joinPaths([...parents, ...(typeof value === 'string' ? [value] : [])], attrs.includes('index'));
          const element = attr('element');
          const elementName = element && element.value && element.value.expression && element.value.expression.type === 'JSXElement' ? jsxName(element.value.expression.openingElement.name) : null;
          const depth = ancestors.filter((a) => a.type === 'JSXElement' && jsxName(a.openingElement.name) === 'Route').length - 1;
          facts.routes.push({ path: value, fullPath, index: attrs.includes('index'), element: elementName, line: line(node), depth, hasChildren: Boolean(parent && parent.children && parent.children.some((ch) => ch.type === 'JSXElement')) });
        }
        if (name === 'a') {
          const href = attr('href');
          if (href && href.value && href.value.type === 'Literal' && /^\/(?!\/)/.test(String(href.value.value))) facts.internalHrefs.push({ line: line(node), href: href.value.value });
        }
        if (attrs.includes('disabled')) {
          const d = attr('disabled');
          if (d.value && d.value.type === 'JSXExpressionContainer') facts.disabledExpr += 1;
        }
        if (/\.Provider$/.test(name)) facts.providerJsx.push({ name, line: line(node) });
        if (attrs.includes('dangerouslySetInnerHTML')) facts.dangerous.push({ line: line(node) });
        if (attrs.includes('onSubmit')) facts.onSubmit += 1;
        if (['input', 'textarea', 'select'].includes(name)) {
          const typeAttr = attr('type');
          const type = typeAttr && typeAttr.value && typeAttr.value.type === 'Literal' ? typeAttr.value.value : 'text';
          if (!['submit', 'button', 'reset', 'hidden', 'image'].includes(type)) {
            const bound = type === 'checkbox' || type === 'radio' ? attrs.includes('checked') : attrs.includes('value');
            facts.fields.push({ line: line(node), tag: name, controlled: bound && attrs.includes('onChange') });
          }
        }
        const cls = attr('className');
        if (cls && cls.value) facts.classNames.push(code.slice(cls.value.start, cls.value.end));
        const key = attr('key');
        if (key && key.value && key.value.type === 'JSXExpressionContainer') {
          // key={index} : deuxième paramètre du callback de .map() ; key={Math.random()} : instable.
          const mapCall = [...ancestors].reverse().find((a) => a.type === 'CallExpression' && calleeName(a) === 'map' && isFunctionNode(a.arguments[0]));
          const second = mapCall && mapCall.arguments[0].params[1];
          const indexParam = second && second.type === 'Identifier' ? second.name : null;
          let unstable = false;
          full(key.value.expression, (n) => {
            if (n.type === 'Identifier' && n.name === indexParam) unstable = true;
            if (n.type === 'MemberExpression' && !n.computed && ['random', 'now', 'randomUUID'].includes(n.property.name)) unstable = true;
          });
          if (unstable) facts.indexKeys.push({ line: line(node) });
        }
        break;
      }
      case 'CallExpression': {
        const callee = node.callee;
        if (callee.type === 'Identifier') {
          if (/^use[A-Z]/.test(callee.name)) facts.hooks[callee.name] = (facts.hooks[callee.name] || 0) + 1;
          if (callee.name === 'fetch') facts.fetchCalls.push({ line: line(node) });
          if (callee.name === 'createContext') {
            facts.createContext += 1;
            const decl = [...ancestors].reverse().find((a) => a.type === 'VariableDeclarator');
            if (decl && decl.id.type === 'Identifier') facts.contextVars.push(decl.id.name);
          }
          if (callee.name === 'useEffect' && isFunctionNode(node.arguments[0])) {
            const effect = node.arguments[0];
            const deps = node.arguments[1];
            let calls = false;
            full(effect.body, (n) => {
              if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && (n.callee.name === 'fetch' || apiFns.has(n.callee.name))) calls = true;
              if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && apiFns.has(n.callee.object.name)) calls = true;
            });
            let cleanup = false;
            if (effect.body.type === 'BlockStatement') {
              effect.body.body.forEach((st) => {
                if (st.type === 'ReturnStatement' && st.argument && (isFunctionNode(st.argument) || st.argument.type === 'Identifier')) cleanup = true;
              });
            }
            const depNames = deps && deps.type === 'ArrayExpression' ? deps.elements.filter(Boolean).map((e) => code.slice(e.start, e.end)) : null;
            facts.effects.push({ line: line(node), fetches: calls, deps: depNames, cleanup });
            if (!deps) facts.effectsNoDeps += 1;
          }
          if (callee.name === 'useState') {
            facts.useState += 1;
            const arg = node.arguments[0];
            if (arg && arg.type === 'Identifier' && arg.name === 'charger') facts.useStateCharger = true;
            if (arg)
              full(arg, (n) => {
                if (isCall(n, 'charger')) facts.useStateCharger = true;
              });
          }
          if (callee.name === 'useEffect' && isFunctionNode(node.arguments[0])) {
            const effect = node.arguments[0];
            let saves = false;
            full(effect.body, (n) => {
              if (isCall(n, 'sauvegarder')) saves = true;
            });
            if (saves) facts.effectsSaving += 1;
            // setX() appelé directement dans l'effet (hors callback) : une valeur dérivée stockée en double.
            // Au module 8, un effet qui charge des données met à jour chargement / erreur : c'est normal.
            const loads = facts.effects.length > 0 && facts.effects[facts.effects.length - 1].fetches;
            if (!loads) recursive(effect.body, {
              CallExpression: (n, st, c) => {
                if (n.callee.type === 'Identifier' && setters.has(n.callee.name)) facts.setStateInEffect.push({ line: line(n), setter: n.callee.name });
                c(n.callee, st, 'Expression');
                n.arguments.forEach((a) => c(a, st, 'Expression'));
              },
              ArrowFunctionExpression: skipNode,
              FunctionExpression: skipNode,
            });
          }
          break;
        }
        if (callee.type !== 'MemberExpression' || callee.computed || callee.property.type !== 'Identifier') break;
        const method = callee.property.name;
        if (ARRAY_METHODS.includes(method)) facts.arrayMethods.add(method);
        if (method === 'toSorted') facts.arrayMethods.add('sort');
        if (method === 'sort' || method === 'toSorted') {
          if (sortsCopy(callee)) facts.sortCopy += 1;
          else facts.sortInPlace.push({ line: line(node) });
        }
        if (DATA_METHODS.includes(method)) facts.dataMethodCalls.push({ line: line(node), method });
        if (CALLBACK_METHODS.includes(method) && isFunctionNode(node.arguments[0]) && !returnsSomething(node.arguments[0])) facts.callbacksWithoutReturn.push({ method, line: line(node) });
        if (MUTATING.includes(method) && stateVars.has(rootName(callee.object)) && !(method === 'sort' && sortsCopy(callee))) facts.stateMutations.push({ line: line(node), what: `\`.${method}()\` sur l'état` });
        if (DOM_CALLS.includes(method) || (callee.object.type === 'MemberExpression' && !callee.object.computed && callee.object.property.name === 'classList')) facts.domManipulation.push({ line: line(node), what: `\`.${method}()\`` });
        if (method === 'preventDefault') facts.preventDefault += 1;
        break;
      }
      default:
        break;
    }
  });

  // Composant déclaré à l'intérieur d'un autre : recréé (et son état perdu) à chaque rendu.
  facts.components.forEach((c) => {
    full(c.fn.body, (n) => {
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isPascal(n.id.name) && isFunctionNode(n.init) && containsJsx(n.init)) facts.nestedComponents.push({ name: n.id.name, parent: c.name, line: line(n) });
      if (n.type === 'FunctionDeclaration' && n.id && isPascal(n.id.name) && containsJsx(n)) facts.nestedComponents.push({ name: n.id.name, parent: c.name, line: line(n) });
    });
    delete c.fn;
  });

  facts.letNeverReassigned = [...lets.entries()].filter(([name]) => !assigned.has(name)).map(([name, l]) => ({ name, line: l }));
  return facts;
};

// Tous les .js / .jsx de src/ (récursivement).
const listSources = (root) => {
  const src = path.join(root, 'src');
  if (!fs.existsSync(src)) return [];
  const out = [];
  const visit = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) visit(p);
      else if (/\.jsx?$/.test(e.name)) out.push(path.relative(root, p).split(path.sep).join('/'));
    });
  visit(src);
  return out.sort();
};

const analyzeProject = (root) => {
  const files = listSources(root).map((f) => analyzeFile(f, fs.readFileSync(path.join(root, f), 'utf8')));
  const byFile = new Map(files.map((f) => [f.file, f]));
  const all = (key, list = files) => list.flatMap((f) => f[key].map((x) => ({ ...x, file: f.file })));
  const sum = (key) => files.reduce((total, f) => total + f[key], 0);
  const donnees = byFile.get('src/donnees.js');
  const jsxFiles = files.filter((f) => /\.jsx$/.test(f.file));
  const componentFiles = files.filter((f) => f.file.startsWith('src/components/') && /\.jsx$/.test(f.file));
  const components = all('components');
  const usages = all('jsxUsages');

  // Réutilisé avec des props différentes : au moins deux usages JSX dont les attributs diffèrent.
  const byName = usages.reduce((acc, u) => ({ ...acc, [u.name]: [...(acc[u.name] || []), u] }), {});
  const declared = new Set(components.map((c) => c.name));
  const reused = Object.entries(byName)
    .filter(([name, list]) => declared.has(name) && list.length >= 2 && new Set(list.map((u) => u.signature)).size >= 2)
    .map(([name]) => name);
  const withChildren = components.filter((c) => c.children && (byName[c.name] || []).some((u) => u.hasChildren)).map((c) => c.name);

  // main.jsx a le droit d'utiliser document.getElementById('root').
  const domFiles = files.filter((f) => f.file !== 'src/main.jsx');
  const fields = all('fields');
  const empty = { exists: false, external: [], jsx: false, dom: [], methods: new Set(), sortCopy: 0, sortInPlace: [] };
  return {
    files,
    byFile,
    syntaxErrors: files.filter((f) => f.syntaxError).map((f) => `${f.file} : ${f.syntaxError}`),
    varCount: sum('varCount'),
    looseEq: all('looseEq'),
    classicFunctions: all('classicFunctions'),
    concat: all('concat'),
    templates: sum('templates'),
    letNeverReassigned: all('letNeverReassigned'),
    callbacksWithoutReturn: all('callbacksWithoutReturn'),
    eslintDisable: files.filter((f) => f.eslintDisable > 0).map((f) => f.file),
    componentFiles: componentFiles.map((f) => ({ file: f.file, components: f.components.map((c) => c.name) })),
    components,
    multiPerFile: componentFiles.filter((f) => f.components.length > 1).map((f) => f.file),
    misnamed: componentFiles.filter((f) => f.components.length === 1 && path.basename(f.file, '.jsx') !== f.components[0].name).map((f) => f.file),
    tooLong: components.filter((c) => c.lines > 150),
    nested: all('nestedComponents'),
    notDestructured: components.filter((c) => !c.destructured),
    reused,
    withChildren,
    propsMutations: all('stateMutations').filter((m) => m.props),
    dataInJsx: all('dataMethodCalls', jsxFiles),
    donnees: donnees
      ? { exists: true, external: donnees.imports.filter((i) => !i.startsWith('.')), jsx: donnees.hasJsx, dom: [...donnees.domGlobals], methods: donnees.arrayMethods, sortCopy: donnees.sortCopy, sortInPlace: donnees.sortInPlace }
      : empty,
    arrayMethods: new Set(files.flatMap((f) => [...f.arrayMethods])),
    useState: sum('useState'),
    useStateCharger: files.some((f) => f.useStateCharger),
    effectsSaving: sum('effectsSaving'),
    setStateInEffect: all('setStateInEffect'),
    stateMutations: all('stateMutations').filter((m) => !m.props),
    indexKeys: all('indexKeys'),
    onSubmit: sum('onSubmit'),
    preventDefault: sum('preventDefault'),
    fields,
    uncontrolled: fields.filter((f) => !f.controlled),
    localStorageOutside: files.filter((f) => f.file !== 'src/stockage.js' && f.localStorage > 0).map((f) => f.file),
    dangerous: all('dangerous'),
    domManipulation: [...all('domManipulation', domFiles), ...domFiles.filter((f) => f.domGlobals.has('document')).map((f) => ({ file: f.file, line: '?', what: '`document`' }))],
    classNames: files.flatMap((f) => f.classNames),
  };
};

module.exports = { analyzeProject, analyzeFile, ARRAY_METHODS };
