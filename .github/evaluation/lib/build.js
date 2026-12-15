'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { check } = require('./rules');

const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const NPX = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const TIMEOUT = 5 * 60 * 1000;

const run = (root, cmd, args, env = {}) => {
  const res = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', env: { ...process.env, CI: '1', ...env }, timeout: TIMEOUT, maxBuffer: 64 * 1024 * 1024 });
  const output = `${res.stdout || ''}\n${res.stderr || ''}`;
  return { ok: res.status === 0, status: res.status, output };
};

// Lignes utiles d'une sortie (sans codes couleur ni aide de npm), pour le feedback.
const tail = (output, n = 4) => {
  const lines = output
    .replace(/\u001b\[[0-9;]*m/g, '')
    .split('\n')
    .map((l) => l.replace(/^npm (error|ERR!)\s*/, '').trim())
    .filter((l) => l && !/^(A complete log|code |path |command |signal |Run "npm help|aliases:|\[-|\[--|> )/.test(l));
  // npm affiche la cause en premier, puis son aide ; les autres outils finissent par l'erreur.
  return (/^npm (error|ERR!)/m.test(output) ? lines.slice(0, n) : lines.slice(-n)).join(' · ');
};

/**
 * Prépare l'application comme le ferait l'apprenant puis GitHub Pages :
 *  1. npm ci (ou npm install sans package-lock.json) ;
 *  2. npm run build (le build publié) ;
 *  3. npm run lint ;
 *  4. un build de développement non minifié, servi à la racine (/) pour que les adresses du routeur
 *     (/contacts/a3) chargent leurs fichiers ; React affiche ses avertissements, StrictMode actif,
 *     noms des composants conservés) servi aux scénarios du navigateur.
 */
const buildProject = (root) => {
  const r = { install: null, build: null, lint: null, devDir: null, lintErrors: 0, lintWarnings: 0 };
  if (!fs.existsSync(path.join(root, 'package.json'))) {
    r.install = check('Installation', false, '`package.json` est introuvable : garde le projet Vite du template.');
    return r;
  }
  const skip = process.env.KADEA_SKIP_INSTALL && fs.existsSync(path.join(root, 'node_modules'));
  if (!skip) {
    const lock = fs.existsSync(path.join(root, 'package-lock.json'));
    const res = run(root, NPM, [lock ? 'ci' : 'install', '--no-audit', '--no-fund', '--loglevel=error']);
    r.install = check('npm install', res.ok, `\`npm ${lock ? 'ci' : 'install'}\` échoue : ${tail(res.output)}${lock ? ' (package-lock.json est-il à jour ? lance `npm install` et commite-le)' : ''}`);
    if (!res.ok) return r;
  } else r.install = check('npm install', true);

  const build = run(root, NPM, ['run', 'build']);
  r.build = check('npm run build', build.ok, `\`npm run build\` échoue : ${tail(build.output)}`);

  const lint = run(root, NPM, ['run', 'lint']);
  const problems = lint.output.match(/(\d+) problems? \((\d+) errors?, (\d+) warnings?\)/);
  r.lintErrors = problems ? Number(problems[2]) : lint.ok ? 0 : 1;
  r.lintWarnings = problems ? Number(problems[3]) : 0;
  const missing = /Missing script: "lint"/.test(lint.output);
  r.lint = check(
    'npm run lint',
    lint.ok,
    missing ? 'Le script `lint` a disparu de package.json : garde celui du template.' : `\`npm run lint\` : ${problems ? `${r.lintErrors} erreur(s), ${r.lintWarnings} avertissement(s)` : 'échec'} — ${tail(lint.output.split('\n').filter((l) => /error|✖/.test(l)).join('\n'), 3)}`,
  );

  const devDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kadea-react-dev-'));
  const dev = run(root, NPX, ['vite', 'build', '--base', '/', '--minify', 'false', '--outDir', devDir, '--emptyOutDir', '--logLevel', 'error'], { NODE_ENV: 'development' });
  if (dev.ok && fs.existsSync(path.join(devDir, 'index.html'))) r.devDir = devDir;
  else r.devError = `Build impossible : ${tail(dev.output)}`;
  return r;
};

module.exports = { buildProject };
