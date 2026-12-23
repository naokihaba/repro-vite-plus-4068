// Compares the migrated project with the result that the issue reports.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const project = process.argv[2];
const pkg = JSON.parse(readFileSync(path.join(project, 'package.json'), 'utf8'));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const config = readFileSync(path.join(project, 'vite.config.ts'), 'utf8');

// Use the installed vite-plus, not a global vp.
const vp = path.join(project, 'node_modules/.bin/vp');
const lint = spawnSync(vp, ['lint', 'src'], { cwd: project, encoding: 'utf8' });
if (lint.error) {
  throw lint.error;
}
const lintOutput = lint.stdout + lint.stderr;
const formatErrors = lintOutput.match(/prettier\(prettier\)/g)?.length ?? 0;

const prettierConfigDeleted = !existsSync(path.join(project, '.prettierrc'));
const prettierRemoved = !('prettier' in deps);
const pluginKept = 'eslint-plugin-prettier' in deps;
const pluginInConfig = /['"]eslint-plugin-prettier['"]/.test(config);
const ruleInConfig = /['"]prettier\/prettier['"]/.test(config);

console.table({
  '.prettierrc deleted': prettierConfigDeleted,
  'prettier removed from package.json': prettierRemoved,
  'eslint-plugin-prettier still in package.json': pluginKept,
  'eslint-plugin-prettier still in lint.jsPlugins': pluginInConfig,
  'prettier/prettier still in lint.rules': ruleInConfig,
  'prettier/prettier errors from vp lint': formatErrors,
});
console.log(`$ vp lint src (exit ${lint.status})\n${lintOutput}`);

if (!prettierConfigDeleted || !prettierRemoved) {
  console.log('OTHER RESULT: migration did not remove Prettier.');
  process.exit(1);
}
if (pluginKept && pluginInConfig && ruleInConfig && formatErrors > 0) {
  console.log('REPRODUCED: the Prettier config is gone, but prettier/prettier still runs.');
  process.exit(0);
}
if (!pluginKept && !pluginInConfig && !ruleInConfig && lint.status === 0) {
  console.log('NOT REPRODUCED: migration removed the Prettier ESLint integration.');
  process.exit(2);
}
console.log('OTHER RESULT: only a part of the reported result occurs.');
process.exit(1);
