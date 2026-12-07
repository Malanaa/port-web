import { cp, mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'dist')
await rm(output, { recursive: true, force: true })
await mkdir(output, { recursive: true })
for (const item of ['index.html', '404.html', 'about', 'projects', 'assets', 'info', 'privacy', 'ads.txt', 'sitemap.xml', 'robots.txt', 'CNAME', '.nojekyll']) {
  await cp(join(root, item), join(output, item), { recursive: true, filter: path => !path.endsWith('.DS_Store') })
}
console.log('Built the static site in dist/.')
