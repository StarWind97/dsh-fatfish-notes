import type {AttachmentStore,FileAttachmentRef,ImageAttachmentRef} from '@deepseek-ai/dsh-attachment'
import type {WorkspaceFileScope} from '@deepseek-ai/dsh-api-workspace-files'
import type {SessionId} from '@deepseek-ai/dsh-session'
import type {CaptureRead} from '../notes/capture.js'
import {createHash} from 'node:crypto'
import {basename,isAbsolute,resolve} from 'node:path'
import {ATTACHMENT_LIMIT,type CaptureMaterial} from '../contracts/notes.js'
import {NotebookError} from '../domain/errors.js'

export type WorkspaceFileService=Pick<import('@deepseek-ai/dsh-api-workspace-files').WorkspaceFiles,'scopeOf'|'stat'|'readBytes'>
export interface ConversationFileServices {
  llm?:()=>import('@deepseek-ai/dsh-llm').LlmRuntime|undefined
  attachments?:()=>AttachmentStore|undefined
  workspaceFiles?:()=>WorkspaceFileService|undefined
}
export type MaterialReference={kind:'upload';ref:FileAttachmentRef}|{kind:'image';ref:ImageAttachmentRef}|{kind:'delivery';path:string;version?:string}
// DSH 0.3 accepts a path string. DSH 0.4 pairs the authorized roots with a location.
// Keep the host-issued object intact. A file name alone cannot establish a session scope.
type LocalScope = {
  readonly sessionId: SessionId
  readonly roots: readonly {readonly rootDir: string; readonly host: {readonly kind: string}}[]
}
type LocationService = {
  stat(scope: LocalScope, location: {path: string}, signal: AbortSignal): ReturnType<WorkspaceFileService['stat']>
  readBytes(scope: LocalScope, location: {path: string}, options: Parameters<WorkspaceFileService['readBytes']>[2], signal: AbortSignal): ReturnType<WorkspaceFileService['readBytes']>
}

async function deliveryReader(service: WorkspaceFileService | undefined, sessionId: string, signal: AbortSignal) {
  signal.throwIfAborted()
  if (typeof service?.scopeOf !== 'function' || typeof service.stat !== 'function' || typeof service.readBytes !== 'function') {
    throw new NotebookError('conversation_unavailable', '宿主文件服务暂不可用', 503)
  }
  const scope = await service.scopeOf(sessionId as SessionId, signal) as WorkspaceFileScope | LocalScope | undefined
  signal.throwIfAborted()
  if (!scope || scope.sessionId !== sessionId) throw new NotebookError('capture_file_missing', '无法确定文件所属位置')
  if ('roots' in scope) {
    const root = Array.isArray(scope.roots) && scope.roots.length === 1 ? scope.roots[0] : undefined
    if (root?.host?.kind !== 'local' || typeof root.rootDir !== 'string' || !isAbsolute(root.rootDir)) {
      throw new NotebookError('capture_file_missing', '无法确定文件所属位置')
    }
    const current = service as unknown as LocationService
    const location = (path: string) => ({path: resolve(root.rootDir, path)})
    return {
      stat: (path: string) => current.stat(scope, location(path), signal),
      read: (path: string, offset: number, length: number) => current.readBytes(scope, location(path), {range:{offset,length}}, signal),
    }
  }
  if (typeof scope.workspaceRoot !== 'string' || !isAbsolute(scope.workspaceRoot)) {
    throw new NotebookError('capture_file_missing', '无法确定文件所属位置')
  }
  return {
    stat: (path: string) => service.stat(scope, path, signal),
    read: (path: string, offset: number, length: number) => service.readBytes(scope, path, {range:{offset,length}}, signal),
  }
}

export class ConversationFiles {
  constructor(private services:ConversationFileServices={}){}
  async describe(sessionId: string, transcript: Pick<CaptureRead, 'materials' | 'materialReferences'>, signal: AbortSignal) {
    // Resolve once per preview, then renew authorization for each actual download.
    let reader: ReturnType<typeof deliveryReader> | undefined
    for (const material of transcript.materials ?? []) {
      const ref = transcript.materialReferences?.get(material.id)
      if (ref?.kind !== 'delivery') continue
      try {
        reader ??= deliveryReader(this.services.workspaceFiles?.(), sessionId, signal)
        const files = await reader
        const stat = await files.stat(ref.path)
        signal.throwIfAborted()
        material.bytes = stat.bytes ?? null
        material.available = Number.isSafeInteger(stat.bytes) && stat.bytes !== undefined && stat.bytes >= 0
          && typeof stat.version === 'string' && stat.version.length > 0
        ref.version = stat.version
      } catch {
        signal.throwIfAborted()
        material.available = false
      }
    }
  }
  async read(sessionId:string,material:CaptureMaterial,ref:MaterialReference,signal:AbortSignal,progress?:(bytes:number)=>void):Promise<Buffer>{
    if(!material.available||material.bytes===null)throw new NotebookError('capture_file_missing',`无法读取“${material.name}”，请取消选择该文件后重试`)
    if(material.bytes>ATTACHMENT_LIMIT)throw new NotebookError('attachment_limit',`“${material.name}”超过 100 MiB`)
    const chunks:Buffer[]=[];let length=0
    const add=(b:Uint8Array)=>{signal.throwIfAborted();length+=b.length;if(length>material.bytes!||length>ATTACHMENT_LIMIT)throw new NotebookError('capture_file_changed','文件已变化，请重新选择');chunks.push(Buffer.from(b));progress?.(length)}
    if(ref.kind==='delivery'){
      const files = await deliveryReader(this.services.workspaceFiles?.(), sessionId, signal)
      if (!ref.version) throw new NotebookError('capture_file_changed', '文件已变化，请重新选择')
      while(length<material.bytes){const part=await files.read(ref.path,length,Math.min(2*1024*1024,material.bytes-length));if(part.version!==ref.version||part.offset!==length||!part.data.length)throw new NotebookError('capture_file_changed','文件读取期间发生变化，请重新选择');add(part.data)}
      if((await files.stat(ref.path)).version!==ref.version)throw new NotebookError('capture_file_changed','文件读取期间发生变化，请重新选择')
    }else{
      const store=this.services.attachments?.();if(!store)throw new NotebookError('conversation_unavailable','宿主附件服务暂不可用')
      if(ref.kind==='upload')for await(const b of store.readFileStream(ref.ref,signal))add(b)
      else {const image=await store.readImage(ref.ref,signal);add(image.data)}
    }
    if(length!==material.bytes)throw new NotebookError('capture_file_changed','附件内容不完整')
    const bytes=Buffer.concat(chunks,length)
    if(ref.kind!=='delivery'&&createHash('sha256').update(bytes).digest('hex')!==ref.ref.attachmentId.replace(/^sha256:/,''))throw new NotebookError('capture_file_changed','附件校验失败')
    return bytes
  }
}
export const materialName=(path:string,fallback:string)=>basename(path.replace(/\\/g,'/'))||fallback
