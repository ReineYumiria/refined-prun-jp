import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import ts from 'typescript';

function validVersion(value) {
  return (
    typeof value === 'string' &&
    /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){0,3}$/.test(value) &&
    value.split('.').every(x => Number(x) <= 65535) &&
    value.split('.').some(x => Number(x) > 0)
  );
}

export function versionComesFromManifest(source) {
  const ast = ts.createSourceFile('startup.ts', source, ts.ScriptTarget.Latest, true);
  let found = false;
  function visit(node) {
    if (
      ts.isPropertyAssignment(node) &&
      node.name.getText(ast) === 'version' &&
      ts.isPropertyAccessExpression(node.initializer) &&
      node.initializer.name.text === 'version' &&
      ts.isCallExpression(node.initializer.expression) &&
      node.initializer.expression.expression.getText(ast) === 'chrome.runtime.getManifest' &&
      node.initializer.expression.arguments.length === 0
    ) {
      found = true;
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return found;
}

export function validateBuild(sourceManifest, manifest, files, startupSource) {
  const errors = [];
  for (const [label, value] of [
    ['public', sourceManifest],
    ['dist', manifest],
  ]) {
    if (
      !value ||
      typeof value !== 'object' ||
      value.manifest_version !== 3 ||
      typeof value.name !== 'string' ||
      !value.name.trim() ||
      !validVersion(value.version)
    ) {
      errors.push(`${label}: invalid required manifest fields`);
    }
  }
  if (errors.length > 0) {
    return errors;
  }
  if (sourceManifest.version !== manifest.version) {
    errors.push('public/dist manifest version mismatch');
  }
  if (JSON.stringify(sourceManifest) !== JSON.stringify(manifest)) {
    errors.push('public/dist manifest contents mismatch');
  }
  const required = new Set([
    'refined-prun.js',
    'refined-prun.css',
    'refined-prun-prepare.js',
    'refined-prun-startup.js',
    'refined-prun-recovery.js',
    'json/fallback-fio-responses/allplanets.json',
  ]);
  function icons(value) {
    if (typeof value === 'string') {
      required.add(value);
    } else {
      for (const p of Object.values(value ?? {})) {
        required.add(p);
      }
    }
  }
  icons(manifest.icons);
  icons(manifest.action?.default_icon);
  if (manifest.action?.default_popup) {
    required.add(manifest.action.default_popup);
  }
  if (manifest.background?.service_worker) {
    required.add(manifest.background.service_worker);
  }
  for (const item of manifest.content_scripts ?? []) {
    for (const p of [...(item.js ?? []), ...(item.css ?? [])]) {
      required.add(p);
    }
  }
  for (const entry of manifest.web_accessible_resources ?? []) {
    for (const resource of entry.resources ?? []) {
      if (typeof resource !== 'string') {
        errors.push('Invalid web accessible resource');
      } else if (!resource.includes('*')) {
        required.add(resource);
      }
    }
  }
  for (const p of required) {
    if (
      typeof p !== 'string' ||
      p.startsWith('/') ||
      p.includes('..') ||
      !files.has(p) ||
      files.get(p).length === 0
    ) {
      errors.push(`Missing or unsafe required file: ${String(p)}`);
    }
  }
  if (
    !versionComesFromManifest(startupSource) ||
    !versionComesFromManifest(files.get('refined-prun-startup.js') ?? '')
  ) {
    errors.push('Runtime version must come from chrome.runtime.getManifest().version');
  }
  for (const [name, content] of files) {
    if (!name.endsWith('.js')) {
      continue;
    }
    for (const match of content.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g)) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(name), match[1]));
      if (!files.has(target)) {
        errors.push(`Missing module: ${target}`);
      }
    }
  }
  return errors;
}

export function checkBuild(root) {
  const out = path.join(root, 'dist');
  const files = new Map();
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(p);
      } else {
        files.set(path.relative(out, p).split(path.sep).join('/'), fs.readFileSync(p, 'utf8'));
      }
    }
  }
  walk(out);
  return validateBuild(
    JSON.parse(fs.readFileSync(path.join(root, 'public/manifest.json'), 'utf8')),
    JSON.parse(files.get('manifest.json') ?? 'null'),
    files,
    fs.readFileSync(path.join(root, 'src/refined-prun-startup.ts'), 'utf8'),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const errors = checkBuild(path.resolve(fileURLToPath(new URL('..', import.meta.url))));
    if (errors.length > 0) {
      throw new Error(errors.join('\n'));
    }
    console.log('Build integrity check passed.');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}
