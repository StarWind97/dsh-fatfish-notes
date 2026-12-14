import * as React from 'react'
import {useEffect,useState} from 'react'
import type {NotebookView,NoteListItem,NoteSelection,NoteView} from '../contracts/notes.js'
import {noteContent,type NotesController,type NotesState} from './notes-controller.js'
import {currentRepository} from './api.js'
import type {RowAction} from './RowMenu.js'
import type {T} from './locale.js'
import {PaperDialog} from './paper/PaperDialog.js'
import {NoteExport} from './NoteExport.js'
import {LibraryTransfer} from './LibraryTransfer.js'
import {TransientNotice} from './TransientNotice.js'
import {operationError} from './NoteTools.js'
import {editedNotebookTitle,notebookTitle,sameNamedNotebook} from '../notes/notebooks.js'

type Edit={kind:'rename'|'move'|'trash'|'purge';note:NoteListItem}|{kind:'book-rename'|'book-remove';book:NotebookView}
/** Shared row actions keep the existing revision, edit-lease and deletion checks. */
export function useItemActions(controller:NotesController,state:NotesState,t:T,open:(id:string)=>Promise<unknown>,created?:()=>void,readingRoot?:React.RefObject<HTMLElement | null>){
  const [edit,setEdit]=useState<Edit|null>(null),[value,setValue]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[confirmed,setConfirmed]=useState(false)
  const [exporting,setExporting]=useState<{note:NoteView;repository:number|undefined;readingElement:HTMLElement|null;allTags:boolean}|null>(null),[exportBook,setExportBook]=useState<string|null>(null),[undo,setUndo]=useState<NoteSelection|null>(null)
  const [downloadStarted,setDownloadStarted]=useState(false)
  const duplicate=edit?.kind==='book-rename'&&!!sameNamedNotebook(state.notebooks,value,edit.book.notebookId)
  useEffect(()=>{setUndo(null)},[state.section,controller.libraryEpoch])
  function begin(next:Edit,text=''){setEdit(next);setValue(text);setError('');setConfirmed(false)}
  async function run(work:()=>Promise<boolean>){setBusy(true);setError('');try{if(await work()){setEdit(null);return true}setError(controller.getSnapshot().error==='notebook_name_taken'?t('notesBookNameTaken'):operationError(controller,t));return false}catch{setError(t('sessionOperationFailed'));return false}finally{setBusy(false)}}
  async function trash(note:NoteListItem,purge:boolean){const ok=await run(()=>controller.batch([{noteId:note.noteId,expectedHeads:note.heads}],purge?'purge':'trash'));if(ok&&!purge){const latest=await controller.api('/notes/get',{noteId:note.noteId});setUndo({noteId:note.noteId,expectedHeads:latest.note.heads})}}
  function noteActions(note:NoteListItem):RowAction[]{
    const notes=[{noteId:note.noteId,expectedHeads:note.heads}],locked=busy||state.operation
    if(note.status==='trashed')return [{label:t('notesRestore'),disabled:locked,run:()=>void run(()=>controller.batch(notes,'restore'))},{label:t('batchPurge'),disabled:locked,danger:true,run:()=>begin({kind:'purge',note})}]
    return [
      {label:note.pinned?t('paperUnpinNote'):t('paperPinNote'),run:()=>void run(()=>controller.manage({notes,action:note.pinned?'unpin':'pin'}))},
      {label:t('notesRenameBook'),run:()=>begin({kind:'rename',note},note.title)},
      {label:t(note.favorite?'findUnfavorite':'findFavorite'),run:()=>void run(()=>controller.manage({notes,action:note.favorite?'unfavorite':'favorite'}))},
      {label:t('organizeMove'),run:()=>begin({kind:'move',note},note.notebookId??'')},
      {label:t('paperDuplicate'),run:()=>void run(async()=>{const ok=await controller.manage({notes,action:'duplicate'});if(ok)created?.();return ok})},
      {label:t('notesExport'),run:()=>void run(async()=>{const repository=currentRepository();const target=state.noteId===note.noteId?(await controller.freezeExport())?.note:(await controller.api('/notes/get',{noteId:note.noteId})).note;if(!target||currentRepository()!==repository)return false;const leaf=state.noteId===note.noteId&&!state.editing?readingRoot?.current?.querySelector<HTMLElement>('.paper-leaf')??null:null;const readingElement=leaf?.querySelector('.paper-reading')?.getClientRects().length?leaf:null;setDownloadStarted(false);setExporting({note:target,repository,readingElement,allTags:!!readingElement?.querySelector('.paper-tags [aria-expanded=true]')});return true})},
      {label:t('notesTrashAction'),danger:true,run:()=>begin({kind:'trash',note})},
    ].map(a=>({...a,disabled:locked}))
  }
  function bookActions(book:NotebookView):RowAction[]{const books=state.notebooks.filter(b=>[b.current,...b.conflicts].every(r=>r.status==='active')),index=books.findIndex(b=>b.notebookId===book.notebookId)
    const move=(delta:number)=>{const ids=books.map(b=>b.notebookId),other=index+delta;[ids[index],ids[other]]=[ids[other]!,ids[index]!];void run(()=>controller.reorderNotebooks(ids))}
    return [
    {label:t('bookMoveUp'),disabled:index<=0,run:()=>move(-1)},
    {label:t('bookMoveDown'),disabled:index<0||index===books.length-1,run:()=>move(1)},
    {label:t('notesNew'),run:()=>void controller.create({notebookId:book.notebookId}).then(ok=>{if(ok)created?.()})},
    {label:t('notesRenameBook'),run:()=>begin({kind:'book-rename',book},notebookTitle(book,t))},
    {label:t('bookSetGlobalDefault'),disabled:book.isDefault,run:()=>void run(()=>controller.notebook(book.current.title,book,false,{makeDefault:true}))},
    {label:t('bookExport'),run:()=>setExportBook(book.notebookId)},
    {label:t('notesRemoveBook'),disabled:book.isDefault,danger:true,run:()=>begin({kind:'book-remove',book},'move')},
  ].map(a=>({...a,disabled:a.disabled||busy||state.operation}))}
  async function accept(){
    if(!edit||duplicate)return
    if('note' in edit){const notes=[{noteId:edit.note.noteId,expectedHeads:edit.note.heads}];if(edit.kind==='trash'||edit.kind==='purge')await trash(edit.note,edit.kind==='purge');else await run(()=>controller.manage({notes,action:edit.kind==='rename'?'rename':'move',...(edit.kind==='rename'?{title:value.trim()}:{notebookId:value})}))}
    else await run(()=>controller.notebook(edit.kind==='book-rename'?editedNotebookTitle(edit.book,value,t):edit.book.current.title,edit.book,edit.kind==='book-remove',edit.kind==='book-remove'?{removal:value as 'move'|'trash',expectedNoteCount:edit.book.noteCount??0}:{}))
  }
  const danger=edit?.kind==='purge'||edit?.kind==='book-remove'&&value==='trash'
  const dialogs=<>{exporting&&<NoteExport readingElement={exporting.readingElement} allTags={exporting.allTags} controller={controller} state={{...state,noteId:exporting.note.noteId,note:exporting.note,draft:noteContent(exporting.note),loadingNote:false,operation:false,composing:false,conflict:null}} t={t} onClose={()=>setExporting(null)} onDownloaded={()=>{setExporting(null);setDownloadStarted(true)}} freeze={async()=>({note:exporting.note,isCurrent:()=>currentRepository()===exporting.repository})}/>} {exportBook&&<LibraryTransfer controller={controller} state={state} t={t} close={()=>setExportBook(null)} initialExport={exportBook}/>}
    {edit&&<PaperDialog title={edit.kind==='book-remove'?t('notesRemoveBook'):edit.kind==='trash'?t('notesTrashAction'):edit.kind==='purge'?t('batchPurge'):edit.kind==='move'?t('organizeMove'):t('notesRenameBook')} closeLabel={t('paperClose')} locked={busy} onClose={()=>setEdit(null)}><div className="paper-dialog-content paper-reuse-fields">
      <p title={'note' in edit?edit.note.title:notebookTitle(edit.book,t)} style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{'note' in edit?edit.note.title:notebookTitle(edit.book,t)}</p>
      {(edit.kind==='rename'||edit.kind==='book-rename')&&<label>{t('fieldName')}<input autoFocus maxLength={240} aria-invalid={duplicate||undefined} value={value} onChange={e=>{setValue(e.target.value);setError('')}}/></label>}
      {duplicate&&<p role="alert">{t('notesBookNameTaken')}</p>}
      {edit.kind==='book-rename'&&<p>{t('bookRenameEverywhere')}</p>}
      {edit.kind==='move'&&<label>{t('notesNotebook')}<select value={value} onChange={e=>setValue(e.target.value)}>{state.notebooks.filter(b=>b.current.status==='active').map(b=><option key={b.notebookId} value={b.notebookId}>{notebookTitle(b,t)}</option>)}</select></label>}
      {edit.kind==='trash'&&<p>{t('trashCanRestore')}</p>}
      {edit.kind==='purge'&&<p>{t('batchPurgeConfirm',{count:1})}</p>}
      {edit.kind==='book-remove'&&<><p>{t('notesBookCount',{count:edit.book.noteCount??0})}</p><label><input type="radio" checked={value==='move'} onChange={()=>{setValue('move');setConfirmed(false)}}/>{t('bookTrashMoveDefault')}</label><label><input type="radio" checked={value==='trash'} onChange={()=>setValue('trash')}/>{t('bookTrashWithNotes')}</label></>}
      {danger&&<label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> {edit.kind==='purge'?t('confirmPermanentDelete'):t('confirmTrashBookNotes')}</label>}{error&&<p role="alert">{error}</p>}
    </div><footer><button disabled={busy} onClick={()=>setEdit(null)}>{t('cancel')}</button><button className={danger?'paper-danger':'paper-primary'} disabled={busy||duplicate||danger&&!confirmed||(['rename','book-rename','move'].includes(edit.kind)&&!value.trim())} onClick={()=>void accept()}>{t(busy?'loading':edit.kind==='trash'?'notesTrashAction':'organizeApply')}</button></footer></PaperDialog>}
    {error&&!edit&&<p role="alert">{error} <button onClick={()=>setError('')}>{t('paperClose')}</button></p>}
    {downloadStarted&&<TransientNotice t={t} identity="export-started" message={t('notesDownloadStarted')} milliseconds={5000} close={()=>setDownloadStarted(false)}/>}
    {undo&&<TransientNotice t={t} identity={undo.noteId+undo.expectedHeads.join()} message={error||t('paperMoved')} close={()=>setUndo(null)} busy={busy} paused={!!error} action={()=>void run(()=>controller.batch([undo],'restore')).then(ok=>{if(ok)setUndo(null)})}/>}
  </>
  return {noteActions,bookActions,dialogs,exportBook:(id:string)=>setExportBook(id),setDownloadNotice:setDownloadStarted,offerUndo:setUndo}
}
