import {lstat} from 'node:fs/promises'
import {readDeletion} from './deletion.js'
import {safePath, utf8, type NoteFiles} from './files.js'
import {inspectBatch, inspectionBatchSize, inventoryStamp} from './inventory.js'
import {fail, object} from './validation.js'

// Keep only the validated owner, never the capture payload or a deletion decision.
interface CheckedRecord {stamp: string; noteId: string}
const capacity = 8192
const parallelReadLimit = 64 * 1024

async function identity(files: NoteFiles, path: string) {
  const absolute = files.path(path)
  await safePath(absolute)
  const stat = await lstat(absolute, {bigint:true})
  if (!stat.isFile() || stat.nlink !== 1n) fail('note_path')
  const stamp = stat.ino && stat.ctimeNs && stat.mtimeNs ? inventoryStamp(path, stat) : undefined
  return {stamp, size:stat.size}
}

async function readOwner(files: NoteFiles, path: string, limit?: number): Promise<string> {
  if (path.startsWith('deleted/')) {
    const noteId = readDeletion(JSON.parse(utf8(await files.read(path, 1024))))
    if (path !== `deleted/${noteId}.json`) fail('note_path')
    return noteId
  }
  const value = object(JSON.parse(utf8(await files.read(path, limit))))
  const data = value.data && typeof value.data === 'object' ? object(value.data) : value
  return String(data.noteId)
}

/** Direct checks also cover missed watcher events. Keep potentially large JSON reads serial. */
export class RecordChecks {
  private readonly checked = new Map<string, CheckedRecord>()

  clear() { this.checked.clear() }

  private async owner(files: NoteFiles, path: string, deleted: ReadonlySet<string> | undefined, parallel: boolean) {
    const {stamp, size} = await identity(files, path)
    const prior = this.checked.get(path)
    // A cached match alone must never authorize removal.
    if (prior && prior.stamp === stamp && !deleted?.has(prior.noteId)) return prior.noteId
    this.checked.delete(path)
    if (parallel && size > parallelReadLimit) return undefined
    // Cap the actual read too, in case the file grew after inspection.
    const noteId = await readOwner(files, path, parallel ? parallelReadLimit : undefined)
    if (stamp && stamp !== (await identity(files, path)).stamp) fail('note_changed')
    if (stamp && noteId.length <= 26 && this.checked.size < capacity)
      this.checked.set(path, {stamp, noteId})
    return noteId
  }

  async owners(files: NoteFiles, paths: string[], deleted?: ReadonlySet<string>) {
    const owners: string[] = []
    try {
      for (let i = 0; i < paths.length; i += inspectionBatchSize) {
        const batch = paths.slice(i, i + inspectionBatchSize)
        const results = await inspectBatch(batch, path => this.owner(files, path, deleted, true))
        for (const [j, path] of batch.entries()) {
          const owner = results[j] ?? await this.owner(files, path, deleted, false)
          if (owner === undefined) fail('note_changed')
          owners.push(owner)
        }
      }
      return owners
    } catch (error) {
      this.clear()
      throw error
    }
  }
}
