import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

// Translate the repository's reviewed, public, static TypeScript editorial data
// using the already locked TypeScript compiler. No CMS, database, network or
// secrets are accessed; the generated file is standalone portal data.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(resolve(root, 'package.json'));
const ts = require('typescript');
const prettier = require('prettier');
const source = resolve(root, 'apps/web/lib');
const loaded = new Map();
const allowed = new Set([
  'reviewed-programme-outlines',
  'psychology-library',
  'events',
  'schools',
]);
function load(name) {
  if (!allowed.has(name))
    throw new Error(`Unsupported public catalogue dependency: ${name}`);
  if (loaded.has(name)) return loaded.get(name);
  const code = readFileSync(resolve(source, `${name}.ts`), 'utf8');
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  });
  const exports = {};
  loaded.set(name, exports);
  // Only repository-owned, explicitly allowlisted editorial modules participate.
  Function(
    'exports',
    'require',
    outputText,
  )(exports, (path) => {
    if (!path.startsWith('./'))
      throw new Error(`Unsupported runtime dependency: ${path}`);
    return load(path.slice(2));
  });
  return exports;
}
const { reviewedProgrammeOutlines, shortTermProgramme } = load(
  'reviewed-programme-outlines',
);
const { luminolEvents } = load('events');
const { getSchools } = load('schools');
const locales = ['en', 'fr', 'ar'];
const programmes = [...reviewedProgrammeOutlines, shortTermProgramme].map(
  ({ slug, sourceKind, title, summary, modules, audience, paid }) => ({
    slug,
    school: slug === shortTermProgramme.slug ? 'training' : 'psychology',
    sourceKind,
    title,
    summary,
    modules,
    audience,
    pricing: paid === true ? 'paid' : paid === false ? 'free' : 'enquire',
  }),
);
const known = new Set(programmes.map(({ slug }) => slug));
const events = luminolEvents
  .filter(({ id }) => !known.has(id))
  .map(({ id, date, free, kind, title, audience, pageHref }) => ({
    id,
    date,
    kind,
    title,
    audience,
    pricing: free ? 'free' : 'paid',
    href: pageHref ?? '/events',
  }));
const schools = Object.fromEntries(
  locales.map((locale) => [
    locale,
    Object.fromEntries(
      Object.entries(getSchools(locale)).map(
        ([slug, { name, introduction, programs }]) => [
          slug,
          { name, introduction, programs },
        ],
      ),
    ),
  ]),
);
const data = { programmes, events, schools };
const target = resolve(root, 'apps/portal/lib/catalogue-data.json');
const output = await prettier.format(JSON.stringify(data), {
  parser: 'json',
  ...(await prettier.resolveConfig(target)),
});
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== output)
    throw new Error(
      'Public catalogue snapshot is stale; run node scripts/generate-portal-catalogue.mjs',
    );
} else writeFileSync(target, output);
