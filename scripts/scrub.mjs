// Post-build: remove anything in the static HTML that names the build tools.
import { readdirSync, readFileSync, writeFileSync, statSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
// Rename bundle files whose names reveal the framework (e.g. Booker.astro_astro_type_script...js)
const renames = {};
for (const f of walk('dist/static')) {
  const base = f.split('/').pop();
  if (!/astro/i.test(base)) continue;
  const ext = base.slice(base.lastIndexOf('.'));
  const nb = 'b-' + createHash('sha1').update(base).digest('hex').slice(0, 10) + ext;
  renameSync(f, f.replace(base, nb));
  renames[base] = nb;
}
let n = 0;
for (const f of walk('dist')) {
  if (!/\.(html|css|js)$/.test(f)) continue;
  const s = readFileSync(f, 'utf8');
  let out = s;
  for (const [a, b] of Object.entries(renames)) out = out.split(a).join(b);
  out = out
    .replace(/<meta name="generator"[^>]*>/gi, '')
    .replace(/\sdata-astro-[a-z-]+(="[^"]*")?/g, '')
    .replace(/\/\*#\s*sourceMappingURL=[^*]*\*\//g, '')
    .replace(/\/\/# sourceMappingURL=\S+/g, '');
  if (out !== s) { writeFileSync(f, out); n++; }
}
console.log(`scrub: cleaned ${n} files`);
