import test from 'node:test'
import assert from 'node:assert/strict'
import { createGitBackend, type GitRunner } from '../src/git/backend.js'
import type { GitSnapshot } from '../src/git/types.js'

const mib = 1024 * 1024
const sha = (i: number) => i.toString(16).padStart(40,'0')
function fixture(count: number, max: number, runner: GitRunner) {
  const entries = new Map(Array.from({length:count}, (_,i) => [String(i),{sha:sha(i),type:'blob',mode:'100644'}]))
  const snapshot: GitSnapshot = {entries,revision:sha(1),treeSha:sha(2)}
  const backend = createGitBackend({rootDir:process.cwd(),remote:'https://github.com/example/notes.git',runner})
  const requests = new Map([...entries.keys()].map(p => [p,max]))
  return { entries, read: (signal?: AbortSignal) => backend.readTextBatch(snapshot,requests,signal) }
}

test('227 tiny deletion records use two bounded batches without size queries and stop on cancellation', async () => {
  const controller = new AbortController(), calls:number[] = []
  let cancel = false
  const f = fixture(227,1024,async (args,opts) => {
    assert.equal(args[1],'--batch')
    const ids = String(opts?.input).trim().split('\n')
    calls.push(ids.length)
    if(cancel)controller.abort()
    return {exitCode:0,stdout:'',bytes:Buffer.from(ids.map(id=>id+' blob 1\nx\n').join(''))}
  })
  assert.equal((await f.read()).size,227)
  assert.deepEqual(calls,[128,99])
  cancel = true
  await assert.rejects(f.read(controller.signal),{code:'cancelled'})
  assert.deepEqual(calls,[128,99,128])
  f.entries.get('226')!.mode='120000'
  await assert.rejects(f.read(),{code:'unsafe_path'})
  assert.equal(calls.length,3)
})

test('text reads split at 16 MiB, allow a single larger object, and preserve byte boundaries', async () => {
  const sizes=[8*mib,8*mib,1,16*mib+1,0]
  const calls:number[][]=[]
  const f=fixture(sizes.length,20*mib,async(args,opts)=>{
    const ids=String(opts?.input).trim().split('\n')
    if(args[1]==='--batch-check')return {exitCode:0,stdout:ids.map((id,i)=>id+' blob '+sizes[i]+'\n').join('')}
    const indexes=ids.map(id=>parseInt(id,16))
    calls.push(indexes)
    return {exitCode:0,stdout:'',bytes:Buffer.concat(indexes.flatMap(i=>[
      Buffer.from(sha(i)+' blob '+sizes[i]+'\n'),Buffer.alloc(sizes[i]!,i),Buffer.from('\n')
    ]))}
  })
  const result=await f.read()
  assert.deepEqual(calls,[[0,1],[2],[3],[4]])
  assert.deepEqual([...result.values()].map(b=>b.length),sizes)
  assert.equal(result.get('3')!.at(-1),3)
})

test('size probe rejects missing, extra, malformed, reordered, oversized and inconsistent blobs before reuse', async () => {
  const a=sha(0)+' blob 2\n', b=sha(1)+' blob 1\n'
  let value='',reads=0
  const f=fixture(2,10*mib,async(args)=>{
    if(args[1]==='--batch-check')return {exitCode:0,stdout:value}
    reads++
    return {exitCode:0,stdout:'',bytes:Buffer.from(sha(0)+' blob 1\nx\n'+b+'y\n')}
  })
  for(const output of [a,a+b+b,b+a,a+b.trim(),a+sha(1)+' missing\n',a+b.replace('blob','tree'),a+b.replace(' 1',' -1')]){
    value=output
    await assert.rejects(f.read(),{code:'note_corrupt'})
  }
  value=a+b.replace(' 1',' 10485761')
  await assert.rejects(f.read(),{code:'note_limit'})
  assert.equal(reads,0)
  value=a+b
  await assert.rejects(f.read(),{code:'note_corrupt'})
  value=a.replace(' 2',' 1')+b
  assert.equal((await f.read()).size,2)
})
