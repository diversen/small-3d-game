import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const graphics = /\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i;

function version(reference, owner) {
  if (/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(reference)) return reference;
  const asset = new URL(reference, reference.startsWith('/') ? root : owner);
  if (!graphics.test(asset.pathname) && !/\.(?:css|js)$/i.test(asset.pathname)) return reference;

  const file = reference.startsWith('/') ? new URL(asset.pathname.slice(1), root) : asset;
  if (asset.pathname.endsWith('.css')) {
    rewrite(file, css => css.replace(/url\(\s*(["']?)([^"')]+?)\1\s*\)/gi,
      (match, quote, url) => graphics.test(url.split(/[?#]/)[0])
        ? `url(${quote}${version(url, file)}${quote})` : match));
  }
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12);
  asset.searchParams.set('v', hash);
  return reference.split(/[?#]/)[0] + asset.search + asset.hash;
}

function rewrite(file, transform) {
  const before = readFileSync(file, 'utf8');
  const after = transform(before);
  if (before !== after) writeFileSync(file, after);
}

// A classic script carries the GLB bytes so opening index.html from disk also works.
const model = readFileSync(new URL('models/slagteren.glb', root));
const bundle = new URL('models/slagteren.js', root);
const script = `// Generated from slagteren.glb by version-assets.mjs.\nconst slagterenGLB = '${model.toString('base64')}';\n`;
if (!existsSync(bundle) || readFileSync(bundle, 'utf8') !== script) writeFileSync(bundle, script);

const index = new URL('index.html', root);
rewrite(index, html => html.replace(/\b(src|href)=(["'])(.*?)\2/gi,
  (_, name, quote, url) => `${name}=${quote}${version(url, index)}${quote}`));
