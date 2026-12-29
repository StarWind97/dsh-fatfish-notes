import {api,createApi,ApiError,setWindowHeaders,type Api} from './api.js'
import type {EditAccess,NotesController} from './notes-controller.js'
import type {WorkspaceState,WindowSurface} from '../contracts/workspace.js'
import {browserStorage} from './note-recovery.js'

export interface WindowState { connected:boolean;registered:boolean;server:WorkspaceState|null;busy:boolean;message:string|null;restart:boolean }
/** Shared lifecycle for embedded and standalone views; no second note writer. */
export class NotesWorkspace implements EditAccess {
  readonly windowId:string
  readonly recoveryScope:string
  private state:WindowState={connected:false,registered:false,server:null,busy:false,message:null,restart:false}
  private listeners=new Set<()=>void>()
  private registration:Promise<void>|undefined
  private chain:Promise<unknown>=Promise.resolve()
  private timer:ReturnType<typeof setInterval>|undefined
  private watching:AbortController | undefined
  private polling=false
  private handling=false
  private stopped=false
  private controller:NotesController|undefined
  private seenSequence=-1
  private requestedHandoff:string|null=null
  readonly api:Api
  private visible=true
  setVisible(value:boolean){this.visible=value}
  private headers=(path:string,body:unknown)=>{
    const s=this.state.server,headers:Record<string,string>={'x-notebook-window':this.windowId,'x-notebook-epoch':s?.serviceEpoch??''}
    const request=path==='/notes/draft'&&body&&typeof body==='object'&&'request' in body?body.request:body
    const noteId=request&&typeof request==='object'&&'noteId' in request?request.noteId:undefined
    if(s?.owned&&(noteId===s.owned.noteId||path==='/workspace/action'))headers['x-notebook-lease']=s.owned.leaseId
    return headers
  }
  constructor(readonly surface:WindowSurface,private call:Api=api,scope=''){
    if(surface==='conversation'&&call===api)this.call=createApi(globalThis.fetch,this.headers)
    this.api=this.call
    const key=`fatfish-notes-window:${surface}${scope?':'+scope:''}`,storage=browserStorage()
    let id:string|undefined
    try{id=storage?.getItem(key)??undefined}catch{}
    this.windowId=id&&/^[a-f0-9-]{36}$/.test(id)?id:crypto.randomUUID()
    try{storage?.setItem(key,this.windowId)}catch{}
    this.recoveryScope=`${surface}:${this.windowId}`
  }
  getSnapshot=()=>this.state
  subscribe=(fn:()=>void)=>{this.listeners.add(fn);return()=>{this.listeners.delete(fn)}}
  private emit(patch:Partial<WindowState>){this.state={...this.state,...patch};this.listeners.forEach(fn=>fn())}
  bind(controller:NotesController){this.controller=controller}
  start(){
    if(this.surface!=='conversation')setWindowHeaders(this.headers)
    void this.ready().then(()=>this.watch()).catch(()=>{})
    this.timer=setInterval(()=>void this.poll(),2000)
  }
  dispose(){this.stopped=true;this.watching?.abort();clearInterval(this.timer);if(this.surface!=='conversation')setWindowHeaders(()=>({}));this.listeners.clear()}
  private serial<T>(work:()=>Promise<T>):Promise<T>{const result=this.chain.then(work,work);this.chain=result.catch(()=>{});return result}
  private accept(server:WorkspaceState){
    const prior=this.state.server
    if(prior&&(server.serviceEpoch!==prior.serviceEpoch||server.repositoryId!==prior.repositoryId)){
      this.controller?.pauseInput(true);this.emit({connected:false,restart:true,message:'windowRestart'});return
    }
    if(!this.state.connected||!this.state.registered||this.state.message==='windowOffline'||JSON.stringify(server)!==JSON.stringify(prior))
      this.emit({server,registered:true,connected:true,...(this.state.message==='windowOffline'?{message:null}:{})})
    this.controller?.pauseInput(this.state.busy||this.state.restart)
  }
  ready():Promise<void>{
    if(this.state.registered)return Promise.resolve()
    return this.registration??=this.serial(async()=>{
      try{const server=await this.call('/workspace/register',{windowId:this.windowId,surface:this.surface});this.seenSequence=server.changeSeq;this.accept(server)}
      catch(e){this.emit({connected:false,message:'windowOffline'});throw e}
      finally{this.registration=undefined}
    })
  }
  writable(noteId:string){const s=this.state;return s.connected&&!s.restart&&s.server?.owned?.noteId===noteId&&s.server.owned.expiresAt>Date.now()}
  private async action(action:'acquire'|'release'|'handoff'|'cancel'|'ack',noteId?:string,requestId?:string){
    await this.ready()
    return this.serial(async()=>{try{const s=await this.call('/workspace/action',{action,...(noteId?{noteId}:{}),...(requestId?{requestId}:{})});this.accept(s);return s}catch(e){await this.failed(e);throw e}})
  }
  async acquire(noteId:string){if(this.state.restart)throw new ApiError('window_expired');await this.action('acquire',noteId);this.emit({message:null})}
  async release(noteId?:string){if(!this.state.server?.owned)return;await this.action('release',noteId)}
  private async failed(e:unknown){
    const code=e instanceof ApiError?e.code:'network'
    if(['network','window_expired','personal_repository_changed'].includes(code)){
      this.controller?.pauseInput(true);this.emit({connected:false,message:code==='network'?'windowOffline':'windowRestart',restart:code!=='network'})
      if(code!=='network'){
        try{const live=await this.call('/workspace/register',{windowId:this.windowId,surface:this.surface})
          if(live.serviceEpoch!==this.state.server?.serviceEpoch||live.repositoryId!==this.state.server?.repositoryId){if(!this.controller?.getSnapshot().composing&&!this.controller?.importing)location.reload()}
        }catch{/* Retry when the original DSH service becomes available. */}
      }
    }
  }
  // Keep the long request outside serial(): it must never block a heartbeat or lease handoff.
  private watch() {
    const server = this.state.server
    if (this.surface === 'conversation' || this.stopped || this.state.restart ||
        !this.state.connected || !server || server.repositoryId === null || this.watching) return
    const repositoryId = server.repositoryId
    const controller = new AbortController()
    this.watching = controller
    const listen = async () => {
      let cursor = this.seenSequence
      while (!controller.signal.aborted && this.state.connected && !this.state.restart) {
        const started = Date.now()
        const {changeSeq} = await this.call('/workspace/wait',
          {repositoryId, changeSeq:cursor}, controller.signal)
        if (controller.signal.aborted || this.state.restart || !this.state.connected) return
        // Renew a normal long wait immediately. Back off if a duplicate window displaced us.
        if (changeSeq <= cursor) {
          if (Date.now() - started < 1000) return
          continue
        }
        cursor = changeSeq
        const s = this.controller?.getSnapshot()
        if (s && !this.state.server?.owned && !s.editing && !s.dirty && !s.composing &&
            !s.operation && !s.saving && !s.loadingNote && !this.controller?.importing) {
          await this.refreshChanged(cursor)
        }
      }
    }
    void listen().catch(() => {
      // Optional acceleration only. A failed wait must not invalidate the editor's lease.
    }).finally(() => { if (this.watching === controller) this.watching = undefined })
  }

  private async refreshChanged(sequence: number) {
    const c = this.controller
    if (!c || this.stopped || sequence <= this.seenSequence || c.getSnapshot().loadingList) return
    // Claim the sequence synchronously so a concurrent heartbeat cannot refresh it twice.
    this.seenSequence = sequence
    await c.refresh(true, true)
  }
  async poll(){
    if(this.stopped||this.polling||(!this.visible&&!this.state.server?.owned))return
    this.polling=true
    try{
      await this.ready()
      const c=this.controller,selected=c?.getSnapshot().noteId
      await this.serial(async()=>this.accept(await this.call('/workspace/state',{...(selected?{noteId:selected}:{})})))
      if(this.state.restart){if(!c?.getSnapshot().composing&&!c?.importing)location.reload();return}
      const s=this.state.server!
      if(this.requestedHandoff&&selected!==this.requestedHandoff){await this.cancel();if(s.owned)await this.release(s.owned.noteId)}
      if(c?.getSnapshot().editing&&!this.writable(c.getSnapshot().noteId!)){
        c.pauseInput(true);this.emit({message:'windowLeaseLost'})
      }
      this.watch()
      await this.refreshChanged(s.changeSeq)
      const h=s.handoff
      if(h?.incoming&&c&&!this.handling&&!c.getSnapshot().composing&&!c.importing){
        this.handling=true;this.emit({busy:true});c.pauseInput(true)
        try{if(!await c.saveEdits()){await this.action('cancel',undefined,h.id);this.emit({message:'windowHandoffFailed'})}}
        finally{this.handling=false;this.emit({busy:false});c.pauseInput(false)}
      }
      if(this.requestedHandoff&&s.owned?.noteId===this.requestedHandoff&&c){
        const noteId=this.requestedHandoff;this.requestedHandoff=null
        // Do not use open(): its leave path would release the newly granted lease.
        if(c.getSnapshot().noteId===noteId)await c.beginEdit()
      }
      if(s.command&&this.surface==='standalone'&&c&&!this.handling){
        if(!c.getSnapshot().editing||c.getSnapshot().noteId===s.command.noteId){await this.openCommand(true)}
      }
    }catch(e){await this.failed(e)}finally{this.polling=false}
  }
  async handoff(){const id=this.controller?.getSnapshot().noteId;if(!id)return;this.requestedHandoff=id;try{await this.action('handoff',id);await this.poll()}catch{this.requestedHandoff=null;this.emit({message:'windowHandoffFailed'})}}
  async cancel(){const h=this.state.server?.handoff;if(h)await this.action('cancel',undefined,h.id);this.requestedHandoff=null}
  async resume(){
    const c=this.controller,id=c?.getSnapshot().noteId;if(!c||!id)return
    // Keep the original heads: saveEdits uses the normal keep-both recovery rule.
    try{await this.acquire(id);c.pauseInput(false);this.emit({message:null});await c.saveEdits()}catch{this.emit({message:'windowHandoffFailed'})}
  }
  async open(){
    const c=this.controller;if(!c||!await c.leave())return
    this.emit({message:'windowOpening'})
    try{const result=await this.call('/workspace/open',{...(c.getSnapshot().noteId?{noteId:c.getSnapshot().noteId!}:{})});this.emit({message:result.reused&&!result.focused?'windowFindExisting':null})}catch{this.emit({message:'windowOpenFailed'})}
  }
  async openCommand(accept:boolean){const command=this.state.server?.command,c=this.controller;if(!command||!c)return
    if(accept&&c.getSnapshot().noteId!==command.noteId&&!await c.open(command.noteId))return
    await this.action('ack',undefined,command.id)
  }
  dismiss(){this.emit({message:null})}
}
