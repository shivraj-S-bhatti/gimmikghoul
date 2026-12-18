// Search the upstream index locally. Never load a project as code.
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { parse } from 'yaml';
const revision = 'f335ec5618aa2b687c62c1fbbf724b6fa2a445f4';
const source = 'https://raw.githubusercontent.com/pkmn/ai/' + revision + '/static/projects.yml';
const path = new URL('../.cache/projects-' + revision + '.yml', import.meta.url);
let bytes;
try {
  bytes = await readFile(path);
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}
const cached = !!bytes;
if (!cached) {
  const response = await fetch(source);
  if (!response.ok) throw Error('Directory fetch failed ' + response.status);
  bytes = Buffer.from(await response.arrayBuffer());
}
if (
  createHash('sha256').update(bytes).digest('hex') !==
  '4bdeca2be64993faa3abba9ebed09b74005fced51e074209d02139c02ce1b2ef'
)
  throw Error('Directory checksum mismatch');
if (!cached) {
  await mkdir(new URL('.', path), { recursive: true });
  await writeFile(path, bytes);
}
const all = parse(bytes.toString(), { maxAliasCount: 0 });
const [filter = '', ...extra] = process.argv.slice(2);
if (extra.length) throw Error('Use one substring or --all.');
const projects = all
  .filter(
    (entry) =>
      filter === '--all' ||
      (filter
        ? JSON.stringify(entry).toLowerCase().includes(filter.toLowerCase())
        : /vgc|doubles/i.test(JSON.stringify(entry))),
  )
  .map((p) => ({
    name: p.name || p.source || p.site,
    source: p.source || null,
    site: p.site || null,
    listedLicense: p.license || null,
    engines: [p.engine]
      .flat()
      .filter(Boolean)
      .map((v) => v.name || v),
    language: p.language || null,
  }));
console.log(
  JSON.stringify(
    {
      index: 'pkmn/ai contributors, CC BY-SA 4.0, filtered directory',
      source,
      scope: 'Unverified links. No compatibility or redistribution implied.',
      total: all.length,
      withSource: all.filter((e) => e.source).length,
      matching: projects.length,
      projects,
    },
    null,
    2,
  ),
);
