import { readFileSync } from 'node:fs';
import { invoke, tools } from './position.mjs';
const [name] = process.argv.slice(2);
if (!name)
  console.log(
    JSON.stringify(
      Object.fromEntries(Object.entries(tools).map(([k, t]) => [k, t.description])),
      null,
      2,
    ),
  );
else {
  try {
    console.log(JSON.stringify(invoke(name, JSON.parse(readFileSync(0, 'utf8'))), null, 2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
