import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const item of ['index.html', '404.html', 'feed.xml', 'about', 'projects', 'assets', 'articles', 'info', 'images', 'Newsletter', 'privacy', 'ads.txt', 'sitemap.xml', 'robots.txt', 'CNAME', '.nojekyll']) {
  try { await stat(join(root, item)); }
  catch (error) { if (error.code === 'ENOENT') continue; throw error; }
  await cp(join(root, item), join(output, item), { recursive: true, filter: source => !source.endsWith('.DS_Store') });
}
console.log('Static site built in dist/ — all public routes and assets included.');
