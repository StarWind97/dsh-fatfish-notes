import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {suggestMetadata} from '../src/host/note-suggestion.js'
import {NoteModelBridge} from '../src/host/note-model.js'
import {NoteConversation} from '../src/host/note-conversation.js'
import {NoteRepository} from '../src/notes/repository.js'
import {NoteCaptureService} from '../src/notes/capture.js'
import {NoteCaptureBridge} from '../src/client/note-capture-bridge.js'
import {fixture,request} from './fixtures/notes-capture.js'
import type {CaptureMessage,CaptureRequest,CaptureSelection} from '../src/contracts/notes.js'
import {ApiError} from '../src/client/api.js'
import {translator} from '../src/domain/localization.js'

const metadata={title:'观测笔记',summary:'保留这次观测的结论和线索。',tags:['观测']}
test('metadata uses the Host model catalog only for sessions without a selection', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'notes-catalog-'))
  const repo = new NoteRepository(dir)
  const f = fixture(), conversation = new NoteConversation(() => f.controller)
  const abort = new AbortController()
  const selected = {...request, cut:await conversation.open(request.sessionId,abort.signal)}
  let calls = 0
  const controller = {...f.controller, async *follow() {
    yield {type:'snapshot',header:{id:request.sessionId},projections:{values:{}}}
  }}
  const llm = {async prepareCall(options:{provider:string;model:string}) {
    calls++
    assert.equal(options.provider,'provider')
    assert.equal(options.model,'fallback')
    return {config:{},async *stream(){
      yield {type:'text-delta',text:JSON.stringify(metadata)}
      yield {type:'finish',reason:{kind:'stop'}}
    }}
  }}
  const run = (defaultModel:()=>Promise<{provider:string;model:string}|undefined>) =>
    suggestMetadata(selected,conversation,new NoteModelBridge(()=>controller as never,repo,{llm:()=>llm as never,defaultModel}),abort.signal)
  try {
    for (const missing of [{}, {prepareCall:true}, {async prepareCall(){return {config:{}}}}]) {
      const model = new NoteModelBridge(()=>controller as never,repo,{
        llm:()=>missing as never, defaultModel:async()=>({provider:'provider',model:'fallback'}),
      })
      await assert.rejects(suggestMetadata(selected,conversation,model,abort.signal),{code:'ai_unavailable'})
    }
    await assert.rejects(run(async()=>undefined),{code:'ai_unavailable'})
    await assert.rejects(run(async()=>{throw new Error('catalog unavailable')}),{code:'ai_unavailable'})
    assert.deepEqual(await run(async()=>({provider:'provider',model:'fallback'})),metadata)
    await assert.rejects(run(async()=>{abort.abort();return {provider:'provider',model:'fallback'}}),{name:'AbortError'})
    assert.equal(calls,1)
  } finally { await rm(dir,{recursive:true,force:true}) }
})

test('preview generates selected metadata without a note or conversation message; only confirmation saves',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'notes-preview-')),f=fixture(),repo=new NoteRepository(dir),signals=new AbortController()
  const prompts:string[]=[]
  const controller={...f.controller,async *follow(){yield {type:'snapshot',header:{id:request.sessionId},projections:{values:{modelSelection:{next:{provider:'p',model:'m'}}}}}},prompt(){assert.fail('preview must not create chat messages')}}
  const llm={async prepareCall(){return {config:{},async *stream(o:any){prompts.push(o.messages[0].content[0].text);assert.deepEqual(o.tools,[]);yield {type:'text-delta',text:JSON.stringify(metadata)};yield {type:'finish',reason:{kind:'stop'}}}}}}
  const services={llm:()=>llm as never,defaultModel:async()=>assert.fail('session selection takes priority')},conversation=new NoteConversation(()=>f.controller),model=new NoteModelBridge(()=>controller as never,repo,services)
  try{
    const cut=await conversation.open(request.sessionId,signals.signal),selected:CaptureRequest={...request,scope:'selection',messageIds:['m2','m3'],cut}
    assert.deepEqual(await suggestMetadata(selected,conversation,model,signals.signal),metadata)
    assert.match(prompts[0]!,/answer 3/);assert.doesNotMatch(prompts[0]!,/answer 111/)
    await suggestMetadata(selected,conversation,model,signals.signal,translator('en'))
    assert.match(prompts[1]!,/^Write the title, summary and tags in English\./)
    assert.match(prompts[1]!,/answer 3/)
    assert.equal((await repo.files.scan()).paths.length,0,'preview creates no note, journal or source')
    const service=new NoteCaptureService(repo,conversation)
    assert.throws(()=>service.capture({...selected,metadata:{...metadata,title:'  '}}),{code:'capture_title'})
    const saved=await service.capture({...selected,metadata,autoMetadata:true})
    assert.equal(saved.note.current.title,metadata.title);assert.equal(saved.note.current.summary,metadata.summary);assert.deepEqual(saved.note.current.tags,metadata.tags)
    assert.match(saved.note.current.body,/answer 3/);assert.equal(saved.enrichmentJobId,null)
    await assert.rejects(service.capture({...selected,metadata:{...metadata,title:'Changed'}}),{code:'capture_request_mismatch'})
  }finally{await rm(dir,{recursive:true,force:true})}
})

test('metadata suggestions send a bounded sample of text in one call even with many images',async()=>{
  const cut={throughSeq:96,capturedAt:'2026-11-21T00:00:00Z',isSeeded:false}
  const messages:CaptureMessage[]=Array.from({length:96},(_,seq)=>({
    id:`m${seq}`,seq,role:seq%2?'assistant':'user',blocks:[
      {type:'text',text:`第 ${seq} 条的内容 `+'长段落'.repeat(2000)+` 第 ${seq} 条的结论`},
      {type:'image',attachmentId:`image-${seq}`,mediaType:'image/png'},
      {type:'text',text:'仅作附件占位',materialId:`upload:${seq}:0`},
    ],
  }))
  messages.push({id:'image-only',seq:96,role:'assistant',blocks:[{type:'image',attachmentId:'single',mediaType:'image/png'}]})
  const conversation={async readTranscript(){return {messages,complete:true,issues:[]}}}
  let calls=0
  const model:Pick<NoteModelBridge,'dispatch'>={async dispatch(_job,stage){
    calls++
    assert.equal(stage.kind,'final');assert.deepEqual(stage.assetIds,[])
    assert.ok(stage.input.length<=8000)
    assert.match(stage.input,/第 0 条的内容/);assert.match(stage.input,/第 95 条的结论$/)
    assert.doesNotMatch(stage.input,/仅作附件占位|image-/)
    return metadata
  }}
  const signal=new AbortController().signal
  assert.deepEqual(await suggestMetadata({...request,scope:'session',cut},conversation,model,signal),metadata)
  await assert.rejects(suggestMetadata({...request,scope:'selection',cut,messageIds:['image-only']},conversation,model,signal),{code:'ai_no_text'})
  assert.equal(calls,1)
})

test('existing session title and selections survive full-session subtraction and independent file edits',async()=>{
  const messages:CaptureMessage[]=Array.from({length:4},(_,seq)=>({id:`m${seq}`,seq,role:seq%2?'assistant':'user',blocks:[{type:'text',text:`原文 ${seq}`}]}))
  const selection:CaptureSelection={cut:{throughSeq:3,capturedAt:'2026-11-21T00:00:00Z',isSeeded:false},sessionTitle:'会话原题',
    messages,complete:true,issues:[],defaultMessageIds:['m0','m1']}
  const bridge=new NoteCaptureBridge(async(path,input)=>{
    if(path==='/notes/session-context')return {ok:true,workspace:null,notebookId:null} as never
    if(path==='/notes/selection')return selection as never
    if(path==='/notes/suggest'){
      assert.equal((input as CaptureRequest).materialIds,undefined)
      assert.deepEqual((input as CaptureRequest).messageIds,['m0','m2','m3'])
      return {ok:true,metadata} as never
    }
    throw Error(path)
  })
  try{
    await bridge.open('s','m1')
    assert.equal(bridge.getSnapshot()?.metadata?.title,'会话原题')
    bridge.setScope('session')
    bridge.chooseMessages(new Set(messages.map(message=>message.id)))
    assert.equal(bridge.getSnapshot()?.scope,'session')
    bridge.toggleMessages(['m1'])
    assert.equal(bridge.getSnapshot()?.scope,'selection')
    assert.deepEqual(bridge.getSnapshot()?.selected,['m0','m2','m3'])
    assert.equal(bridge.getSnapshot()?.metadata?.title,'会话原题')
    bridge.materials(['image:1:0'])
    await bridge.suggest()
    bridge.materials([])
    assert.deepEqual(bridge.getSnapshot()?.metadata,metadata)
    assert.equal(bridge.getSnapshot()?.suggestionStale,false)
    bridge.toggleMessages(['m2','m3'])
    assert.deepEqual(bridge.getSnapshot()?.metadata,metadata)
    assert.equal(bridge.getSnapshot()?.suggestionStale,true)
  }finally{bridge.dispose()}
})

test('suggestion cancellation and range changes cannot adopt stale metadata or save early',async()=>{
  let resolve!:(v:any)=>void,signal:AbortSignal|undefined,saves=0
  const selection={ok:true,cut:{throughSeq:1,capturedAt:'2026-11-12T00:00:00Z',isSeeded:false},complete:true,issues:[],messages:[{id:'u',seq:0,role:'user',blocks:[{type:'text',text:'观测问题'}]},{id:'a',seq:1,role:'assistant',blocks:[{type:'text',text:'原始答案'}]}],defaultMessageIds:['u','a']}
  const bridge=new NoteCaptureBridge(async(path,input,active)=>{
    if(path==='/notes/session-context')return {ok:true,workspace:null,notebookId:null} as never
    if(path==='/notes/selection')return selection as never
    if(path==='/notes/suggest'){signal=active;return await new Promise(r=>{resolve=r}) as never}
    if(path==='/notes/capture'){saves++;assert.deepEqual((input as CaptureRequest).metadata,metadata);return {ok:true,messageCount:1} as never}
    throw Error(path)
  })
  try{
    await bridge.open('s','a');const pending=bridge.suggest();await bridge.save();assert.equal(saves,0)
    bridge.toggle('u');assert.equal(signal?.aborted,true);resolve({ok:true,metadata});await pending
    assert.notEqual(bridge.getSnapshot()?.metadata?.title,metadata.title)
    const next=bridge.suggest();resolve({ok:true,metadata});await next;assert.deepEqual(bridge.getSnapshot()?.metadata,metadata)
    bridge.metadata({title:''});await bridge.save();assert.equal(saves,0)
    bridge.metadata({title:metadata.title});await bridge.save();assert.equal(saves,1)
    await bridge.open('s','a');const last=bridge.suggest();bridge.close();resolve({ok:true,metadata});await last;assert.equal(bridge.getSnapshot(),null)
  }finally{bridge.dispose()}
})

test('failed suggestion keeps manual fields editable and allows a later confirmed save',async()=>{
  let saved:CaptureRequest|undefined
  const bridge=new NoteCaptureBridge(async(path,input)=>{
    if(path==='/notes/session-context')return {ok:true,workspace:null,notebookId:null} as never
    if(path==='/notes/selection')return {ok:true,cut:{throughSeq:0,capturedAt:'2026-11-12T00:00:00Z',isSeeded:false},complete:true,issues:[],messages:[{id:'m',seq:0,role:'user',blocks:[{type:'text',text:'[上传文件：资料.pdf]',materialId:'upload:0:0'},{type:'text',text:'保存的原文'}]}],defaultMessageIds:['m']} as never
    if(path==='/notes/suggest')throw new ApiError('ai_unavailable')
    if(path==='/notes/capture'){saved=input as CaptureRequest;return {ok:true,messageCount:1} as never}
    throw Error(path)
  })
  try{await bridge.open('s');assert.equal(bridge.getSnapshot()?.metadata?.title,'保存的原文');bridge.metadata(metadata);await bridge.suggest();assert.equal(bridge.getSnapshot()?.suggestionError,'ai_unavailable');assert.equal(bridge.getSnapshot()?.suggesting,false);assert.deepEqual(bridge.getSnapshot()?.metadata,metadata);assert.equal(saved,undefined);bridge.metadata({summary:''});await bridge.save();assert.equal(saved!.metadata?.summary,'');assert.equal(saved!.autoMetadata,false)}finally{bridge.dispose()}
})
