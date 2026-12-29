import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, rm, writeFile, utimes, link, unlink, rename} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {ulid} from '../src/domain/id.js'
import {NoteFiles} from '../src/notes/files.js'
import {NoteRepository} from '../src/notes/repository.js'
import {deletionData} from '../src/notes/deletion.js'
import {RecordChecks} from '../src/notes/record-checks.js'
import {inspectBatch} from '../src/notes/inventory.js'

const capture = 'captures/' + 'a'.repeat(64) + '.json'
const job = 'jobs/' + 'b'.repeat(64) + '.json'
const receipt = (noteId:string) => JSON.stringify({data:{noteId}})

async function setup(t:TestContext) {
  const dir = await mkdtemp(join(tmpdir(), 'fatfish-records-'))
  const repo = new NoteRepository(dir)
  t.after(async () => {
    repo.close()
    await rm(dir, {recursive:true, force:true, maxRetries:10, retryDelay:100})
  })
  return {dir, repo, files:repo.files, checks:new RecordChecks()}
}

function track(files:NoteFiles) {
  const paths:string[] = [], read = files.read.bind(files)
  files.read = async (path, limit) => { paths.push(path); return read(path, limit) }
  return paths
}

test('unchanged records reuse owners, candidates are reopened, explicit invalidation discards all', async t => {
  const {files, checks} = await setup(t)
  const a = ulid(), b = ulid(), marker = 'deleted/' + a + '.json'
  await files.write(marker, deletionData(a), true)
  await files.write(capture, receipt(b), false)
  await files.write(job, JSON.stringify({noteId:a}), false)
  const paths = [marker, capture, job], reads = track(files)
  for (let i = 0; i < 2; i++) assert.deepEqual(await checks.owners(files, paths), [a,b,a])
  assert.deepEqual([...reads].sort(), [...paths].sort())
  await checks.owners(files, paths, new Set([a]))
  assert.deepEqual(reads.slice(3).sort(), [marker, job].sort())
  checks.clear()
  await checks.owners(files, paths)
  assert.deepEqual(reads.slice(5).sort(), [...paths].sort())
})

test('missed notifications, restored mtime, replacement, bad JSON and links never hide owner changes', async t => {
  const {dir, files, checks} = await setup(t)
  const a = ulid(), b = ulid(), path = files.path(capture), when = new Date(1700000000000)
  const owners = () => checks.owners(files, [capture])
  await files.write(capture, receipt(a), false)
  await utimes(path, when, when)
  assert.deepEqual(await owners(), [a])
  await delay(30)
  await writeFile(path, receipt(b))
  await utimes(path, when, when)
  assert.deepEqual(await owners(), [b])
  const replacement = join(dir, 'other')
  await writeFile(replacement, receipt(a))
  await utimes(replacement, when, when)
  await rename(replacement, path)
  assert.deepEqual(await owners(), [a])
  await link(path, replacement)
  await assert.rejects(owners(), {code:'note_path'})
  await unlink(replacement)
  await writeFile(path, '{')
  await assert.rejects(owners(), SyntaxError)
  await writeFile(path, receipt(b))
  assert.deepEqual(await owners(), [b])
  await unlink(path)
  await assert.rejects(owners(), {code:'ENOENT'})
})

test('tombstone identity mismatch or change during read fails closed and can be repaired', async t => {
  const {files, checks} = await setup(t)
  const id = ulid(), marker = 'deleted/' + id + '.json'
  const owners = () => checks.owners(files, [marker])
  await files.write(marker, deletionData(ulid()), false)
  await assert.rejects(owners(), {code:'note_path'})
  await files.write(marker, deletionData(id), false)
  const read = files.read.bind(files)
  files.read = async (path, limit) => {
    const data = await read(path, limit)
    await writeFile(files.path(path), '{}')
    return data
  }
  await assert.rejects(owners(), {code:'note_changed'})
  files.read = read
  await assert.rejects(owners(), {code:'note_schema'})
  await files.write(marker, deletionData(id), false)
  assert.deepEqual(await owners(), [id])
})

test('a failed inspection drains its siblings before returning the first error in input order', async () => {
  let drained = false
  await assert.rejects(inspectBatch(['first','second','last'], async path => {
    if (path === 'second') throw Error(path)
    await delay(10)
    if (path === 'first') throw Error(path)
    drained = true
  }), /first/)
  assert.ok(drained)
})

test('saving and reopening skips unchanged JSON, purge rechecks owners and keeps unrelated records', async t => {
  const {files, repo, dir} = await setup(t)
  const content = {title:'test', body:'abc', summary:'', tags:[], notebookId:null, status:'active' as const, sourceId:null, assetIds:[]}
  const note = await repo.save({expectedHeads:[], content})
  const {noteId} = note, old = ulid(), marker = 'deleted/' + old + '.json'
  await files.write(marker, deletionData(old), true)
  await files.write(capture, receipt(noteId), false)
  await files.write(job, receipt(ulid()), false)
  await repo.get(noteId)
  const reads = track(files)
  const edit = await repo.save({noteId, expectedHeads:note.heads, content:{...content, body:'new'}})
  assert.equal((await repo.get(noteId)).current.body, 'new')
  assert.deepEqual(reads.filter(p => [marker, capture, job].includes(p)), [])
  await repo.batch([{noteId, expectedHeads:edit.heads}], 'trash')
  const trash = await repo.get(noteId)
  await repo.batch([{noteId, expectedHeads:trash.heads}], 'purge')
  assert.ok(reads.includes(capture))
  await assert.rejects(files.read(capture), {code:'ENOENT'})
  assert.ok(await files.read(job))
  repo.useDirectory(dir)
  const next = track(repo.files)
  await repo.exportObjects()
  assert.ok(next.includes(marker))
})

test('large receipts are read one at a time with the original size limit and in input order', async t => {
  const {files, checks} = await setup(t)
  const paths = [job, capture], ids = [ulid(),ulid()]
  for (const [i, path] of paths.entries())
    await files.write(path, JSON.stringify({noteId:ids[i], body:'x'.repeat(70000)}), false)
  const read = files.read.bind(files)
  let active = 0, peak = 0
  files.read = async (path, limit) => {
    peak = Math.max(peak, ++active)
    try { return await read(path, limit) } finally { active-- }
  }
  assert.deepEqual(await checks.owners(files, paths), ids)
  assert.equal(peak, 1)
})
