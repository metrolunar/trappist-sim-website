#!/usr/bin/env node
'use strict';
/*
 * release.cjs — single source of truth for the publishable file manifest and
 * the release identity. Used by deploy-site.sh and rollback-site.sh so that
 * HASH COVERAGE and UPLOAD COVERAGE are always the same set of files.
 *
 * Paths are read via path.resolve + JSON.parse (never interpolated into a
 * `require('./'+x)`), so absolute and relative dist paths (incl. spaces) work.
 *
 * Commands:
 *   manifest <distDir>                         -> "<immutable|mutable>\t<relpath>" per file,
 *                                                 IN PUBLICATION ORDER (assets, then other
 *                                                 deps, then release.json, then index.html)
 *   write    <distDir> <sha> <dirty> <version> -> writes <distDir>/release.json bound to the manifest
 *   verify   <distDir> [expectedSha]           -> validates metadata + digest; enforces expectedSha if given
 *
 * The artifact digest is computed over a canonical JSON payload of the metadata
 * (known scalar fields only) plus a sorted [path, sha256(file)] list. Each
 * component is length-unambiguous (JSON-escaped strings + per-file hashes), so
 * two different file layouts cannot share a digest input. Every release.json
 * field except artifactSha256 is bound in; unknown fields are rejected.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SITE = 'trappist.lewalabs.com';
const ENTRYPOINT = 'index.html';
const META_FILE = 'release.json';
const DIGEST_VERSION = 'trappist-release-v2';

// The exact metadata schema. verify rejects anything with a different key set.
const META_SCALAR_FIELDS = ['site', 'sourceSha', 'sourceDirty', 'appVersion', 'buildTime'];
const ALL_META_FIELDS = META_SCALAR_FIELDS.concat(['artifactSha256']);

// File types this static site legitimately publishes. Anything else in the
// build tree is rejected before any S3 mutation.
const ALLOWED_EXT = new Set([
  '.html', '.js', '.mjs', '.css', '.json', '.map',
  '.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.ico',
  '.woff', '.woff2', '.ttf', '.eot',
  '.txt', '.xml', '.webmanifest',
]);

function fail(msg) {
  console.error('ERROR: ' + msg);
  process.exit(1);
}

// All regular files under distDir, as sorted posix-relative paths. Rejects
// symlinks and non-regular/unsupported files so the manifest cannot smuggle
// in (or silently drop) bytes relative to what gets uploaded.
function walk(distDir) {
  const root = path.resolve(distDir);
  let rootStat;
  try {
    rootStat = fs.lstatSync(root);
  } catch (e) {
    fail(`cannot stat ${distDir}: ${e.message}`);
  }
  if (!rootStat.isDirectory()) fail(`${distDir} is not a directory`);
  const out = [];
  (function rec(dir) {
    for (const name of fs.readdirSync(dir).sort()) {
      const abs = path.join(dir, name);
      const ls = fs.lstatSync(abs);
      const rel = path.relative(root, abs).split(path.sep).join('/');
      if (ls.isSymbolicLink()) fail(`symlink not allowed in artifact: ${rel}`);
      if (ls.isDirectory()) { rec(abs); continue; }
      if (!ls.isFile()) fail(`unsupported non-regular file in artifact: ${rel}`);
      const ext = path.extname(rel).toLowerCase();
      if (!ALLOWED_EXT.has(ext)) fail(`unsupported file type in artifact: ${rel}`);
      out.push(rel);
    }
  })(root);
  return out.sort();
}

// walk + shared preflight: the site entrypoint must exist as a regular file.
function publishableFiles(distDir) {
  const files = walk(distDir);
  if (!files.includes(ENTRYPOINT)) fail(`artifact missing required root ${ENTRYPOINT}`);
  return files;
}

function sha256File(abs) {
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

// Publication order: assets first, other deps next, release metadata, then the
// entrypoint LAST — so a newly-visible homepage never precedes its deps/metadata.
function orderGroup(rel) {
  if (rel.startsWith('assets/')) return 0;
  if (rel === ENTRYPOINT) return 3;
  if (rel === META_FILE) return 2;
  return 1;
}

// Canonical payload the digest is taken over. Metadata is restricted to the
// known scalar fields in a fixed order (no unknown/nested fields can slip in),
// and files are a sorted [path, contentHash] list — length-unambiguous.
function digestPayload(distDir, meta) {
  const root = path.resolve(distDir);
  const files = publishableFiles(root).filter((r) => r !== META_FILE);
  const scalars = {};
  for (const k of META_SCALAR_FIELDS) scalars[k] = meta[k];
  return {
    v: DIGEST_VERSION,
    meta: scalars,
    files: files.map((rel) => [rel, sha256File(path.join(root, rel))]),
  };
}

function computeDigest(distDir, meta) {
  return crypto.createHash('sha256').update(JSON.stringify(digestPayload(distDir, meta))).digest('hex');
}

function cmdManifest(distDir) {
  if (!distDir) fail('manifest: <distDir> required');
  const files = publishableFiles(distDir).slice().sort((a, b) => {
    const g = orderGroup(a) - orderGroup(b);
    return g !== 0 ? g : (a < b ? -1 : a > b ? 1 : 0);
  });
  for (const rel of files) {
    const mode = orderGroup(rel) === 0 ? 'immutable' : 'mutable';
    process.stdout.write(mode + '\t' + rel + '\n');
  }
}

function cmdWrite(distDir, sourceSha, sourceDirty, appVersion) {
  if (!distDir) fail('write: <distDir> required');
  if (!/^[0-9a-f]{40}$/.test(sourceSha || '')) fail('write: <sha> must be a full 40-char git sha');
  if (sourceDirty !== 'true' && sourceDirty !== 'false') fail('write: <dirty> must be "true" or "false"');
  if (!appVersion) fail('write: <version> required');
  const meta = {
    site: SITE,
    sourceSha,
    sourceDirty: sourceDirty === 'true',
    appVersion,
    buildTime: new Date().toISOString(),
  };
  const artifactSha256 = computeDigest(distDir, meta);
  const full = Object.assign({}, meta, { artifactSha256 });
  fs.writeFileSync(
    path.join(path.resolve(distDir), META_FILE),
    JSON.stringify(full, null, 2) + '\n',
  );
  process.stdout.write(full.sourceSha + '\n');
}

function cmdVerify(distDir, expectedSha) {
  if (!distDir) fail('verify: <distDir> required');
  const rjPath = path.join(path.resolve(distDir), META_FILE);
  if (!fs.existsSync(rjPath)) fail(`${META_FILE} missing in artifact`);
  let obj;
  try {
    obj = JSON.parse(fs.readFileSync(rjPath, 'utf8'));
  } catch (e) {
    fail(`${META_FILE} is not valid JSON: ${e.message}`);
  }
  // Strict schema: exactly the known fields, no more, no less.
  const keys = Object.keys(obj).sort();
  const expectedKeys = ALL_META_FIELDS.slice().sort();
  if (keys.length !== expectedKeys.length || keys.some((k, i) => k !== expectedKeys[i])) {
    fail(`${META_FILE} has unexpected fields: [${keys.join(', ')}] (expected [${expectedKeys.join(', ')}])`);
  }
  if (obj.site !== SITE) fail(`${META_FILE} site must be "${SITE}" (got "${obj.site}")`);
  if (typeof obj.sourceSha !== 'string' || !/^[0-9a-f]{40}$/.test(obj.sourceSha)) fail(`${META_FILE} sourceSha must be a full 40-char sha`);
  if (typeof obj.appVersion !== 'string' || !obj.appVersion) fail(`${META_FILE} appVersion invalid`);
  if (typeof obj.buildTime !== 'string' || Number.isNaN(Date.parse(obj.buildTime))) fail(`${META_FILE} buildTime invalid`);
  if (typeof obj.sourceDirty !== 'boolean') fail(`${META_FILE} sourceDirty must be boolean`);
  if (typeof obj.artifactSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(obj.artifactSha256)) fail(`${META_FILE} artifactSha256 invalid`);
  if (obj.sourceDirty && process.env.ALLOW_DIRTY !== '1') {
    fail('artifact built from a dirty source (sourceDirty=true); refuse to publish. Set ALLOW_DIRTY=1 to override.');
  }
  const recomputed = computeDigest(distDir, obj);
  if (recomputed !== obj.artifactSha256) {
    fail(`artifact digest mismatch: recorded ${obj.artifactSha256} vs actual ${recomputed}`);
  }
  if (expectedSha) {
    if (!/^[0-9a-f]{7,40}$/.test(expectedSha)) fail(`expected reviewed SHA "${expectedSha}" is not a hex sha`);
    // recorded is always the full 40 chars; a full or abbreviated expected must
    // be a prefix of it (a full expected therefore requires an exact match).
    if (!obj.sourceSha.startsWith(expectedSha)) {
      fail(`artifact sourceSha ${obj.sourceSha} does not match expected reviewed SHA ${expectedSha}`);
    }
  }
  process.stdout.write('sourceSha=' + obj.sourceSha + '\n');
  process.stdout.write('artifactSha256=' + obj.artifactSha256 + '\n');
}

const [, , cmd, ...args] = process.argv;
switch (cmd) {
  case 'manifest':
    cmdManifest(args[0]);
    break;
  case 'write':
    cmdWrite(args[0], args[1], args[2], args[3]);
    break;
  case 'verify':
    cmdVerify(args[0], args[1]);
    break;
  default:
    fail(`unknown command: ${cmd || '(none)'} (expected manifest|write|verify)`);
}
