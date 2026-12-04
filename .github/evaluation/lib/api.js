'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { check } = require('./rules');

// Port de l'API lu dans src/api.js (URL_API = "http://localhost:3000"), 3000 par défaut.
const apiPort = (root) => {
  const file = path.join(root, 'src', 'api.js');
  const code = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const m = code.match(/https?:\/\/(?:localhost|127\.0\.0\.1)(?::(\d{2,5}))?/);
  return m && m[1] ? Number(m[1]) : 3000;
};

/**
 * Vérifie db.json : JSON valide, au moins une ressource (tableau d'objets), des id en chaînes.
 */
const checkDb = (root) => {
  const file = path.join(root, 'db.json');
  const r = { exists: fs.existsSync(file), data: null, resources: [], checks: [] };
  if (!r.exists) {
    r.checks.push(check('db.json présent', false, '`db.json` est introuvable à la racine : crée-le à partir de tes données de démonstration.'));
    return r;
  }
  try {
    r.data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    r.checks.push(check('db.json valide', false, `\`db.json\` n'est pas un JSON valide : ${e.message}.`));
    return r;
  }
  r.resources = Object.entries(r.data)
    .filter(([, v]) => Array.isArray(v))
    .map(([name, list]) => ({ name, count: list.length, ids: list.map((o) => (o && typeof o === 'object' ? o.id : undefined)) }));
  const filled = r.resources.filter((x) => x.count > 0);
  r.checks.push(check('Ressources dans db.json', filled.length >= 1, '`db.json` ne contient aucune ressource remplie (ex. `{ "contacts": [ … ] }`).'));
  const badIds = r.resources.flatMap((x) => x.ids.filter((id) => typeof id !== 'string' || id.length === 0).map((id) => `${x.name} : ${JSON.stringify(id)}`));
  r.checks.push(check('id en chaînes', filled.length > 0 && badIds.length === 0, `Des \`id\` ne sont pas des chaînes (${badIds.slice(0, 3).join(', ')}) : json-server génère des chaînes, écris \`"id": "1"\`.`));
  const demo = filled.reduce((n, x) => n + x.count, 0);
  r.checks.push(check('Données de démonstration', demo >= 3, `\`db.json\` ne contient que ${demo} élément(s) : reprends tes données de démonstration.`));
  return r;
};

const portFree = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => resolve(true));
  });

const waitPort = async (port, ms = 15000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (!(await portFree(port))) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
};

// json-server de l'apprenant (devDependencies), sinon celui de l'évaluateur.
const jsonServerBin = (root) => {
  const own = path.join(root, 'node_modules', 'json-server', 'lib', 'bin.js');
  if (fs.existsSync(own)) return { bin: own, own: true };
  try {
    const pkg = require.resolve('json-server/package.json');
    const dir = path.dirname(pkg);
    const meta = JSON.parse(fs.readFileSync(pkg, 'utf8'));
    const rel = typeof meta.bin === 'string' ? meta.bin : meta.bin && (meta.bin['json-server'] || Object.values(meta.bin)[0]);
    return { bin: path.join(dir, rel), own: false };
  } catch {
    return null;
  }
};

/**
 * Lance json-server sur une COPIE de db.json (le fichier de l'apprenant n'est jamais modifié).
 * reset() repart des données de démonstration : chaque scénario commence avec la même base.
 */
const startApi = async (root, db) => {
  const port = apiPort(root);
  const api = { port, url: `http://localhost:${port}`, ok: false, error: null, bin: jsonServerBin(root), child: null, file: null };
  if (!db.data) {
    api.error = 'db.json absent ou invalide';
    return Object.assign(api, { reset: async () => false, stop: async () => {}, read: async () => null });
  }
  if (!api.bin) {
    api.error = 'json-server introuvable (`npm install -D json-server`)';
    return Object.assign(api, { reset: async () => false, stop: async () => {}, read: async () => null });
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kadea-api-'));
  api.file = path.join(dir, 'db.json');

  const stop = async () => {
    if (!api.child) return;
    const child = api.child;
    api.child = null;
    await new Promise((resolve) => {
      child.once('exit', resolve);
      child.kill('SIGTERM');
      setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 2000);
    });
    for (let i = 0; i < 40 && !(await portFree(port)); i += 1) await new Promise((r) => setTimeout(r, 100));
  };

  const start = async () => {
    fs.writeFileSync(api.file, JSON.stringify(db.data, null, 2));
    if (!(await portFree(port))) {
      api.error = `le port ${port} est déjà occupé`;
      return false;
    }
    const child = spawn(process.execPath, [api.bin.bin, api.file, '--port', String(port)], { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (d) => {
      output += d;
    });
    child.stderr.on('data', (d) => {
      output += d;
    });
    api.child = child;
    const up = await waitPort(port);
    if (!up) {
      api.error = `json-server ne démarre pas : ${output.trim().split('\n').slice(-2).join(' ')}`;
      await stop();
      return false;
    }
    return true;
  };

  api.reset = async () => {
    await stop();
    api.ok = await start();
    return api.ok;
  };
  api.stop = async () => {
    await stop();
    fs.rmSync(dir, { recursive: true, force: true });
  };
  // Lit une ressource directement sur l'API (preuve que l'interface a bien envoyé la requête).
  api.read = async (resource) => {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/${resource}`);
      return res.ok ? res.json() : null;
    } catch {
      return null;
    }
  };
  // Contenu du fichier db.json de travail (json-server y écrit chaque modification).
  api.snapshot = () => {
    try {
      return JSON.parse(fs.readFileSync(api.file, 'utf8'));
    } catch {
      return null;
    }
  };
  await api.reset();
  return api;
};

module.exports = { startApi, checkDb, apiPort };
