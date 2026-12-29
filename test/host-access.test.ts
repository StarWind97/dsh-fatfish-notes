import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer, get, IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { Context } from '@deepseek-ai/cordis'
import { ConnectionAuthentication, HostConnectionService } from '@deepseek-ai/dsh-client-connection'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { PeerAdmission } from '@deepseek-ai/dsh-client-connection'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import type { NotebookApplication } from '../src/host/application.js'
import { injectHostRoutes, registerHostRoutes, type HostRouteServices } from '../src/host/host-routes.js'
import { routePaths } from '../src/host/routes.js'
import { createBoundApplication } from './fixtures/bound-app.js'

const admitted = (): PeerAdmission => ({ peer: {} as Extract<PeerAdmission, {peer: unknown}>['peer'] })

test('DSH admission reaches the separate Cordis authentication service and rejects an anonymous caller with 401', async () => {
  const ctx = new Context()
  const routes = new Map<string, WebRoute>()
  const req = new IncomingMessage(new Socket())
  try {
    ctx.provide('webServer', {
      host: '127.0.0.1', getOrigin: () => 'http://127.0.0.1',
      register(route: WebRoute) { routes.set(route.path, route); return () => { routes.delete(route.path) } },
    })
    // A root-owned service would allow undeclared access and mask a missing injection.
    await ctx.plugin(function auth(owner) { new ConnectionAuthentication(owner) })
    await ctx.inject(['connection.authentication'], owner => { new HostConnectionService(owner, []) })
    const app = new Proxy({} as NotebookApplication, { get() { assert.fail('Anonymous request reached application') } })
    await ctx.plugin(function notes(owner) { injectHostRoutes(owner, app) })
    await new Promise<void>(resolve => setImmediate(resolve))
    const route = routes.get('/dsh-fatfish-notes/notes')
    assert.ok(route && 'handler' in route)
    req.headers.host = '127.0.0.1'
    req.url = route.path
    const res = new ServerResponse(req)
    await route.handler(req, res)
    assert.equal(res.statusCode, 401)
  } finally {
    req.destroy()
    await ctx.fiber.dispose()
  }
})

async function serverFor(app: NotebookApplication, connection: HostRouteServices['connection']) {
  const routes = new Map<string, WebRoute>()
  let origin = ''
  const server = createServer((req, res) => {
    const route = routes.get(new URL(req.url!, origin).pathname)
    if (!route) { res.writeHead(404); res.end(); return }
    void route.handler(req, res)
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  const off = registerHostRoutes({ connection, webServer: {
    getOrigin: () => origin,
    register: route => { assert.ok('handler' in route); assert.equal(route.kind, 'exact'); routes.set(route.path, route); return () => { routes.delete(route.path) } },
  } }, app)
  return { origin, routes, off, close: async () => {
    off(); server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve()))
  } }
}

test('every host route rejects before reading the body or reaching notebook services; disposal removes all routes', async () => {
  const app = new Proxy({} as NotebookApplication, { get() { assert.fail('Rejected request reached application') } })
  let status: 401 | 403 | 503 = 401, checked = 0
  const s = await serverFor(app, { admit(req) {
    checked++; assert.equal('readableFlowing' in req ? req.readableFlowing : undefined, null)
    assert.ok(!(req.headers instanceof Headers))
    assert.equal(req.headers['x-access-test'], 'original-request')
    return { rejection: status }
  } })
  try {
    assert.equal(s.routes.size, routePaths.length)
    for (const denied of [401, 403, 503] as const) {
      status = denied
      for (const path of routePaths) {
        const r = await fetch(s.origin + '/dsh-fatfish-notes' + path, { method: 'POST', headers: { 'x-access-test': 'original-request' }, body: 'not even JSON' })
        assert.equal(r.status, denied, path); assert.equal(r.headers.get('cache-control'), 'no-store')
        assert.equal((await r.json() as { code: string }).code, denied === 401 ? 'host_unauthorized' : denied === 403 ? 'host_forbidden' : 'host_access_unavailable')
      }
    }
    assert.equal(checked, routePaths.length * 3)
    s.off(); assert.equal(s.routes.size, 0)
    assert.equal((await fetch(s.origin + '/dsh-fatfish-notes/notes')).status, 404)
  } finally { await s.close() }
})

test('host admission preserves application reads, method and origin fences and malformed-body checks', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'fatfish-host-admission-'))
  const app = await createBoundApplication({ dir })
  const s = await serverFor(app, { admit: admitted })
  const base = s.origin + '/dsh-fatfish-notes'
  try {
    const r = await fetch(base + '/notes'); assert.equal(r.status, 200); assert.ok(Array.isArray((await r.json() as { items: unknown[] }).items))
    for (const headers of [{ origin: 'https://evil.example' }, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { host: 'evil.example' }]) {
      const status = await new Promise<number | undefined>((resolve, reject) => {
        get(base + '/notes', { headers }, response => { response.resume(); response.on('end', () => resolve(response.statusCode)) }).on('error', reject)
      })
      assert.equal(status, 403, JSON.stringify(headers))
    }
    assert.equal((await fetch(base + '/notes/save')).status, 405)
    assert.equal((await fetch(base + '/notes/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'invalid JSON' })).status, 400)
    assert.equal((await fetch(base + '/notes/not-a-route')).status, 404)
  } finally { await s.close(); await app.close(); await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }) }
})

test('host access-check failure denies safely without exposing internal errors', async () => {
  const app = new Proxy({} as NotebookApplication, { get() { assert.fail('Failed check reached application') } })
  const s = await serverFor(app, { admit() { throw new Error('secret internal detail') } })
  try {
    const r = await fetch(s.origin + '/dsh-fatfish-notes/notes'); assert.equal(r.status, 503)
    const text = await r.text(); assert.ok(text.includes('host_access_unavailable')); assert.ok(!text.includes('secret'))
  } finally { await s.close() }
})

test('missing or malformed host admission cannot authorize a request', async () => {
  const app = new Proxy({} as NotebookApplication, { get() { assert.fail('Missing peer reached application') } })
  for (const broken of [{}, {admit:()=>undefined}, {admit:()=>({peer:null})}, {admit:()=>({peer:true})}, {admit:()=>({peer:[]})}, {admit:()=>({rejection:200})}]) {
    const s = await serverFor(app, broken as unknown as HostRouteServices['connection'])
    try {
      const r = await fetch(s.origin + '/dsh-fatfish-notes/notes')
      assert.equal(r.status,503)
      assert.equal((await r.json() as {code:string}).code,'host_access_unavailable')
    } finally { await s.close() }
  }
})

test('partial host route registration is rolled back if a later registration fails', () => {
  let registered = 0, disposed = 0
  assert.throws(() => registerHostRoutes({ connection: { admit: admitted }, webServer: {
    getOrigin: () => 'http://127.0.0.1:12345', register() {
      if (registered === 3) throw new Error('registration failed')
      registered++; return () => { disposed++ }
    },
  } }, {} as NotebookApplication), /registration failed/)
  assert.equal(disposed, registered)
})
