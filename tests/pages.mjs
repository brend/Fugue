import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const html = await readFile(new URL('index.html', dist), 'utf8')
const project = new URL('https://brend.github.io/Fugue/')
const assets = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)]
assert.ok(assets.some(([, path]) => path.endsWith('.js')), 'Missing game script')
assert.ok(assets.some(([, path]) => path.endsWith('.css')), 'Missing stylesheet')
for (const [, path] of assets) {
  const url = new URL(path, project)
  assert.ok(url.href.startsWith(project.href), `Outside project path: ${path}`)
  const file = await stat(new URL(url.pathname.slice(project.pathname.length), dist))
  assert.ok(file.isFile() && file.size > 0, `Missing or empty asset: ${path}`)
}
console.log(`Verified ${assets.length} production assets under ${project.pathname}`)
