import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import ts from 'typescript'

test('published host peer requirements correspond to contracts consumed by the plugin', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as {
    peerDependencies: Record<string, string>
    dsh: { client: { inject: string[] } }
  }
  const consumed = new Set(manifest.dsh.client.inject)
  function visit(node: ts.Node): void {
    const name = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier
      : ts.isModuleDeclaration(node) ? node.name : undefined
    if (name && ts.isStringLiteral(name) && name.text.startsWith('@deepseek-ai/')) {
      consumed.add(name.text.split('/').slice(0, 2).join('/'))
    }
    ts.forEachChild(node, visit)
  }
  async function inspect(directory: string): Promise<void> {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) await inspect(path)
      else if (/\.tsx?$/.test(entry.name)) visit(ts.createSourceFile(path, await readFile(path, 'utf8'), ts.ScriptTarget.Latest, true))
    }
  }
  await inspect(join(root, 'src'))
  const unused = Object.keys(manifest.peerDependencies).filter(name => name.startsWith('@deepseek-ai/') && !consumed.has(name))
  assert.deepEqual(unused, [], 'An unused host peer can reject an otherwise compatible installation')
})

test('DSH host requirements admit 0.x from 0.3.0-rc.1 and exclude 1.x including prereleases', async () => {
  const { evaluatePluginCompatibility } = await import('@deepseek-ai/dsh-app-boot')
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  const peers = Object.entries(manifest.peerDependencies).filter(([name]) => name.startsWith('@deepseek-ai/dsh-'))
  assert.equal(peers.length, 17)
  const lock = JSON.parse(await readFile(new URL('../package-lock.json', import.meta.url), 'utf8')).packages['']
  assert.deepEqual(lock.peerDependencies, manifest.peerDependencies)
  assert.deepEqual(lock.engines, manifest.engines)
  assert.equal(lock.version, manifest.version)
  assert.equal(manifest.peerDependencies['@deepseek-ai/cordis'], '~4.2.0 || ~4.3.0')
  for (const [name, range] of peers) assert.equal(range, manifest.engines.dsh, name)
  const { engines, ...peersOnly } = manifest
  assert.equal(engines.dsh, '>=0.3.0-rc.1 <1.0.0-0')
  for (const candidate of [manifest, peersOnly]) {
    for (const version of ['0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.9', '0.3.0', '0.3.1-alpha.1', '0.3.1-rc.1', '0.3.1', '0.3.99', '0.4.0-0', '0.4.0-alpha.1', '0.4.0-rc.1', '0.4.0', '0.5.0-beta.1', '0.99.99']) {
      assert.equal(evaluatePluginCompatibility(candidate, {}, version), undefined, version)
    }
    for (const version of ['0.2.2-rc.5', '0.3.0-alpha.1', '0.3.0-rc.0', '1.0.0-0', '1.0.0-alpha.1', '1.0.0-rc.1', '1.0.0', '1.0.1', '2.0.0']) {
      assert.ok(evaluatePluginCompatibility(candidate, {}, version), version)
    }
  }
})
