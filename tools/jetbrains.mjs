// Runs the inspections and the formatter of a JetBrains IDE from the command line.
//   npm run inspect   checks the project with .idea/inspectionProfiles and lists what it found
//   npm run format    reformats our files with .idea/codeStyles
// The IDE gets throwaway settings folders, so an open IDE window and its settings are never touched.
// Set IDEA_HOME if the IDE is not in the usual place on macOS.
import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const IDE = join(process.env.IDEA_HOME || '/Applications/IntelliJ IDEA.app/Contents', 'MacOS', 'idea');
const OURS = ['js', 'tests', 'checks', 'tools', 'serve.mjs'];
const LEFT_OUT = /[\\/](\.git|node_modules|out)$|\.mp4$/;

const work = await mkdtemp(join(tmpdir(), 'five-second-ide-'));
const settings = ['config', 'system', 'plugins', 'log'];
const properties = join(work, 'idea.properties');
for (const name of settings) {
  await mkdir(join(work, name));
}
await writeFile(
  properties,
  [...settings.map((name) => `idea.${name}.path=${join(work, name)}`), 'idea.analyze.scope=Ours'].join('\n'),
);

function runIde(args) {
  return new Promise((resolve, reject) => {
    let output = '';
    const child = spawn(IDE, args, { env: { ...process.env, IDEA_PROPERTIES: properties } });
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', reject);
    child.on('exit', (code) => resolve({ code, output }));
  });
}

const plain = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#32;|&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 140);

async function inspect() {
  // a copy, because the IDE writes workspace files next to whatever it opens
  const copy = join(work, 'five-second-clutch');
  const results = join(work, 'results');
  await cp(ROOT, copy, { recursive: true, filter: (path) => !LEFT_OUT.test(path) });
  const profile = join(copy, '.idea/inspectionProfiles/Project_Default.xml');
  const { code, output } = await runIde(['inspect', copy, profile, results, '-v2', '-format', 'json']);
  const found = [];
  for (const file of await readdir(results).catch(() => [])) {
    if (!file.endsWith('.json') || file.startsWith('.')) continue;
    const { problems = [] } = JSON.parse(await readFile(join(results, file), 'utf8'));
    for (const problem of problems) {
      // repeated code is reported without a class of its own
      const { severity, id } = problem.problem_class || { severity: 'NOTE', id: file.replace('.json', '') };
      const path = (problem.file || '').replace('file://$PROJECT_DIR$/', '');
      found.push({ severity, id, where: `${path}:${problem.line}`, text: plain(problem.description || '') });
    }
  }
  if (!output.includes('Done.')) {
    throw new Error(`The IDE did not finish (code ${code}).\n${output.slice(-1500)}`);
  }
  found.sort((a, b) => a.severity.localeCompare(b.severity) || a.id.localeCompare(b.id));
  const bySeverity = {};
  const byKind = {};
  for (const { severity, id, where, text } of found) {
    bySeverity[severity] = (bySeverity[severity] || 0) + 1;
    byKind[id] = (byKind[id] || 0) + 1;
    console.log(`${severity.padEnd(13)} ${id.padEnd(34)} ${where}\n${' '.repeat(14)}${text}`);
  }
  console.log(`\n${found.length} findings`, bySeverity, byKind);
  if (bySeverity.ERROR || bySeverity.WARNING) {
    process.exitCode = 1;
  }
}

async function format() {
  const style = join(ROOT, '.idea/codeStyles/Project.xml');
  const targets = OURS.map((name) => join(ROOT, name));
  const { output } = await runIde(['format', '-s', style, '-r', '-m', '*.js,*.mjs', ...targets]);
  console.log(output.replaceAll(ROOT, ''));
}

try {
  await (process.argv[2] === 'format' ? format() : inspect());
} finally {
  await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
