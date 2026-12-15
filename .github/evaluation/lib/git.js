'use strict';

const { execFileSync } = require('node:child_process');

// Robots et commits de préparation du coach (import du module 7, modèle du module 8).
const BOT_AUTHOR = /\[bot\]|github-actions|classroom|noreply@kadea\.academy/i;
const PREPARATION = /^(Import du projet du module 7|chore: modèle du module 8|Mise à jour de main avec develop|Initial commit$|\[Classroom 50\])/;
// Messages sans information : « update », « fix », « wip », « commit 3 », « . »…
const VAGUE = /^(update|updates|fix|fixes|wip|test|tests|commit|changes?|modif(ication)?s?|maj|ok|done|save|push|final|init|first commit|initial commit|add files? via upload|update [\w./-]+)\s*\d*\s*[.!]*$/i;

const run = (root, args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024 });

// Point de départ du module 8 : le tag fin-module-7, sinon le dernier commit d'import du module 7.
const startPoint = (root) => {
  try {
    run(root, ['rev-parse', '--verify', '-q', 'refs/tags/fin-module-7^{commit}']);
    return { ref: 'fin-module-7', label: 'le tag `fin-module-7`' };
  } catch {
    // pas de tag
  }
  try {
    const sha = run(root, ['log', '-1', '--format=%H', '--grep=^Import du projet du module 7']).trim();
    if (sha) return { ref: sha, label: 'l\'import du projet du module 7' };
  } catch {
    // pas d'import
  }
  return { ref: null, label: 'le début du dépôt' };
};

// Commits de l'apprenant depuis le début du module 8 (null si le dossier n'est pas un dépôt git).
const loadCommits = (root, since) => {
  try {
    return run(root, ['log', '--no-merges', '--format=%H%x09%an%x09%ae%x09%ad%x09%s', '--date=format:%Y-%m-%d', ...(since ? [`${since}..HEAD`] : [])])
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [sha, author, email, day, ...subject] = line.split('\t');
        return { sha, author, email, day, subject: subject.join('\t') };
      })
      .filter((c) => !BOT_AUTHOR.test(`${c.author} ${c.email}`) && !PREPARATION.test(c.subject));
  } catch {
    return null;
  }
};

const isExplicit = (subject) => {
  const text = subject.trim();
  return text.length >= 10 && !VAGUE.test(text) && /[a-zà-ÿ]{3,}.*\s+\S+/i.test(text);
};

// Commits de l'apprenant qui touchent l'évaluateur (dossier .github/).
const evaluatorTouched = (root, since) => {
  try {
    return run(root, ['log', '--no-merges', '--format=%an%x09%ae%x09%h%x09%s', ...(since ? [`${since}..HEAD`] : []), '--', '.github'])
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split('\t'))
      .filter(([author, email, , subject]) => !BOT_AUTHOR.test(`${author} ${email}`) && !PREPARATION.test(subject || ''))
      .map(([, , sha, subject]) => `${sha} ${subject}`);
  } catch {
    return [];
  }
};

// node_modules (ou dist) suivis par git : à retirer et à ignorer.
const trackedJunk = (root) => {
  try {
    return run(root, ['ls-files', '--', 'node_modules', 'dist'])
      .split('\n')
      .filter(Boolean)
      .map((f) => f.split('/')[0]);
  } catch {
    return [];
  }
};

const gitFacts = (root) => {
  const start = startPoint(root);
  const commits = loadCommits(root, start.ref);
  if (!commits) return { available: false, count: 0, days: 0, explicitRatio: 0, vague: [], evaluatorTouched: [], junk: [], since: start.label };
  const days = new Set(commits.map((c) => c.day));
  const vague = commits.filter((c) => !isExplicit(c.subject));
  return {
    available: true,
    count: commits.length,
    days: days.size,
    explicitRatio: commits.length === 0 ? 0 : (commits.length - vague.length) / commits.length,
    vague: vague.slice(0, 3).map((c) => c.subject),
    evaluatorTouched: evaluatorTouched(root, start.ref),
    junk: [...new Set(trackedJunk(root))],
    since: start.label,
  };
};

const currentSha = (root) => {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return run(root, ['rev-parse', '--short', 'HEAD']).trim();
  } catch {
    return 'n/a';
  }
};

module.exports = { gitFacts, currentSha, isExplicit };
