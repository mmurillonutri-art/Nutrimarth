// Revisión rápida del sitio, sin dependencias: node scripts/check.mjs
// Falla (código 1) si algo dejaría la página rota o vacía.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf8');
const errors = [];
const fail = msg => errors.push(msg);

// 1. tips.json: es lo que se edita cada semana; un error aquí deja la sección de consejos vacía.
let tips;
try { tips = JSON.parse(read('tips.json')); } catch (e) { fail(`tips.json no es JSON válido: ${e.message}`); }
if (tips) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tips.fecha ?? '') || Number.isNaN(Date.parse(tips.fecha))) fail('tips.json: "fecha" debe ser una fecha AAAA-MM-DD');
  for (const grupo of ['adultoMayor', 'adultos']) {
    for (const lista of ['consejos', 'glp1']) {
      const items = tips[grupo]?.[lista];
      if (!Array.isArray(items) || items.length === 0) { fail(`tips.json: falta ${grupo}.${lista} (lista con al menos un consejo)`); continue; }
      if (items.length > 6) fail(`tips.json: ${grupo}.${lista} tiene ${items.length} consejos; la página solo muestra 6`);
      items.forEach((t, i) => {
        for (const campo of ['titulo', 'texto']) {
          if (typeof t?.[campo] !== 'string' || !t[campo].trim()) fail(`tips.json: ${grupo}.${lista}[${i}] necesita "${campo}"`);
        }
      });
    }
  }
}

// 2. index.html: archivos locales que existan, datos estructurados válidos, sin estilos en línea (la política de seguridad los bloquea).
const html = read('index.html');
for (const [, ref] of html.matchAll(/\b(?:src|href)="([^"#:]+?)"/g)) {
  if (!existsSync(join(root, ref))) fail(`index.html enlaza a un archivo que no existe: ${ref}`);
}
for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
  try { JSON.parse(json); } catch (e) { fail(`index.html: datos estructurados (JSON-LD) inválidos: ${e.message}`); }
}
if (/<style[\s>]|\sstyle="/.test(html)) fail('index.html: hay estilos en línea; muévalos a styles.css (la política de seguridad los bloquea)');
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
for (const [, ref] of html.matchAll(/\b(?:href="#|aria-controls="|aria-labelledby=")([^"]+)"/g)) {
  if (!ids.includes(ref)) fail(`index.html: referencia a #${ref}, que no existe`);
}

if (errors.length) { console.error(errors.map(e => '✗ ' + e).join('\n')); process.exit(1); }
console.log('✓ Todo en orden');
