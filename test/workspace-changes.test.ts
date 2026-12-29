import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {setImmediate as tick} from 'node:timers/promises'
import {WorkspaceChanges} from '../src/host/workspace-changes.js'
import {EditCoordinator,windowRequest} from '../src/host/edit-coordinator.js'
import {NotesWorkspace} from '../src/client/workspace.js'
import type {NotesController} from '../src/client/notes-controller.js'
import {createApi,type Api} from '../src/client/api.js'
import type {WorkspaceState} from '../src/contracts/workspace.js'

function fixture(timeout=5000) {
  let notify=()=>{}, binding=123
  let resolve!:()=>void
  const promise=new Promise<void>(r=>resolve=r)
  const barrier={promise,resolve}
  const repo={generation:0, onChange(listener:()=>void){notify=listener;return ()=>{notify=()=>{}}},
    async coordinate<T>(work:()=>T|Promise<T>){await barrier.promise;return work()}}
  const workspace=new EditCoordinator(()=>binding,()=>repo.generation)
  const changes=new WorkspaceChanges(repo,workspace,()=>binding,timeout)
  const actor={windowId:randomUUID(),serviceEpoch:workspace.epoch}
  workspace.register(actor.windowId,'standalone')
  function wait(changeSeq=0, signal=new AbortController().signal){
    return windowRequest.run(actor,()=>changes.wait({repositoryId:123,changeSeq},signal))
  }
  return {changes,wait,actor,barrier,workspace,write(){repo.generation++;notify()},switchRepo(){binding++}}
}

test('window notifications wait for completed writes and coalesce changes without a lost wakeup',async()=>{
  const f=fixture()
  try {
    let completed=false
    const waiting=f.wait().then(v=>{completed=true;return v})
    f.write();f.write()
    await tick()
    assert.equal(completed,false)
    f.barrier.resolve()
    assert.deepEqual(await waiting,{ok:true,changeSeq:2})
    assert.equal((await f.wait(1)).changeSeq,2)
    const other=f.wait(2)
    f.write()
    assert.equal((await other).changeSeq,3)
  }finally{f.changes.close()}
})

test('wait validates the actor, repository and epoch before and after sleeping',async()=>{
  const f=fixture(),signal=new AbortController().signal
  try {
    await assert.rejects(f.changes.wait({},signal),{code:'window_expired'})
    await assert.rejects(f.wait(-1),{code:'window_invalid'})
    const first=f.wait()
    f.switchRepo();f.write();f.barrier.resolve()
    await assert.rejects(first,{code:'personal_repository_changed'})
    await assert.rejects(f.wait(),{code:'personal_repository_changed'})
    f.workspace.endLocationChange(true)
    await assert.rejects(f.wait(),{code:'window_expired'})
  }finally{f.changes.close()}
})

test('window wait handles abort, duplicate registration, timeout and shutdown',async()=>{
  const f=fixture(25)
  const hold=setTimeout(()=>{},2000)
  try{
    const first=f.wait(),abort=new AbortController(),second=f.wait(0,abort.signal)
    assert.equal((await first).changeSeq,0)
    abort.abort()
    await assert.rejects(second,{name:'AbortError'})
    await assert.rejects(f.wait(0,abort.signal),{name:'AbortError'})
    assert.equal((await f.wait()).changeSeq,0)
    const pending=f.wait()
    f.changes.close()
    await assert.rejects(pending,{code:'personal_repository_changed'})
  }finally{clearTimeout(hold);f.changes.close()}
})

function reader(surface:'embedded'|'standalone'|'conversation'){
  const server:WorkspaceState={ok:true,serviceEpoch:'host',repositoryId:123,changeSeq:0,available:true,owner:null,owned:null,handoff:null,command:null,theme:null}
  const state={noteId:'test',loadingList:false,editing:false,composing:false,dirty:false,operation:false}
  let count=0
  const waits:Array<{done:(n:number)=>void;fail:()=>void;signal:AbortSignal}>=[]
  const call:Api=async(path,_input,signal)=>{
    if(path!=='/workspace/wait')return {...server} as never
    return new Promise<never>((resolve,reject)=>{
      const fail=()=>reject(Error('offline'))
      waits.push({done:n=>resolve({ok:true,changeSeq:n} as never),fail,signal:signal!})
      signal!.addEventListener('abort',fail,{once:true})
    })
  }
  const ws=new NotesWorkspace(surface,call)
  ws.bind({pauseInput(){},getSnapshot:()=>state,refresh:async(reset:boolean,selected:boolean)=>{
    assert.ok(reset&&selected);count++
  }} as unknown as NotesController)
  ws.start()
  return {ws,server,state,waits,refreshes:()=>count}
}
test('notification refreshes the selected note once, tolerates stale heartbeats and cancels on disposal',async()=>{
  const f=reader('standalone')
  try{
    await tick()
    assert.equal(f.waits.length,1)
    await f.ws.poll()
    f.waits[0]!.done(1);await tick()
    assert.equal(f.refreshes(),1)
    await f.ws.poll()
    f.server.changeSeq=1;await f.ws.poll()
    assert.equal(f.refreshes(),1)
    assert.equal(f.waits.length,2)
  }finally{f.ws.dispose()}
  assert.ok(f.waits[1]!.signal.aborted)
})
test('failed wait retains the heartbeat and does not interfere with editing or a loading list',async()=>{
  const f=reader('embedded')
  try{
    await tick()
    f.state.editing=true
    f.waits[0]!.done(1);await tick()
    f.state.editing=false;f.state.composing=true
    f.waits[1]!.done(2);await tick()
    f.state.composing=false;f.state.loadingList=true
    f.waits[2]!.done(3);await tick()
    f.waits[3]!.fail();await tick()
    assert.equal(f.refreshes(),0)
    assert.ok(f.ws.getSnapshot().connected)
    f.server.changeSeq=3;f.state.loadingList=false
    await f.ws.poll();assert.equal(f.refreshes(),1)
    f.waits[4]!.done(4);await tick()
    assert.equal(f.refreshes(),2)
  }finally{f.ws.dispose()}
})
test('conversation tabs do not hold a long wait each',async()=>{
  const f=reader('conversation')
  try{await tick();await f.ws.poll();assert.equal(f.waits.length,0)}finally{f.ws.dispose()}
})
test('workspace change responses reject invalid sequences',async()=>{
  for(const changeSeq of [-1,0.5,'1',undefined]){
    const call=createApi(async()=>Response.json({ok:true,changeSeq}))
    await assert.rejects(call('/workspace/wait',{repositoryId:123,changeSeq:0}),{code:'invalid_response'})
  }
})
