'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

// Serveur statique local : sert le build de l'application, avec repli sur index.html pour les adresses du routeur.
const startServer = (root) =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = path.normalize(path.join(root, url));
      const rel = path.relative(root, file);
      if (rel.startsWith('..') || /^\.git(hub)?(\/|$)/.test(rel.split(path.sep).join('/'))) {
        res.writeHead(403).end();
        return;
      }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) {
        // Adresse d'une page (/contacts/a, /favoris…) : comme un hébergeur configuré pour React Router,
        // on renvoie index.html et c'est le routeur qui affiche la bonne page (ou la page 404).
        if (path.extname(url) === '' && fs.existsSync(path.join(root, 'index.html'))) file = path.join(root, 'index.html');
        else {
          res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404');
          return;
        }
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((r) => server.close(r)) }));
  });

module.exports = { startServer };
