import {notebookTitle} from '../../notes/notebooks.js'
import {RowMenu,type RowAction} from '../RowMenu.js'
import * as React from 'react'
import { BookOpen, Notebook, Star, PanelLeftClose, Settings, Trash2 } from 'lucide-react'
import type { NotebookView } from '../../contracts/notes.js'
import type { T } from '../locale.js'

export function NotebookNavigation({books,booksReady,selected,actual,actions,trash,disabled,t,collapse,choose,manage,openTrash,favorites,openFavorites,reorder}:{
  booksReady:boolean;reorder:(ids:string[])=>void;favorites:boolean;openFavorites:()=>void;actions:(book:NotebookView)=>RowAction[];actual?:string|null;books:NotebookView[];selected:string|null|undefined;trash:boolean;disabled:boolean;t:T
  collapse:()=>void;choose:(id?:string)=>void;manage:()=>void;openTrash:()=>void
}){
  const nav=React.useRef<HTMLElement>(null),dragged=React.useRef<string|null>(null)
  React.useEffect(()=>{const row=nav.current?.querySelector<HTMLElement>('[data-note-book=true]');if(!row||!nav.current)return;const r=row.getBoundingClientRect(),n=nav.current.getBoundingClientRect();if(r.top<n.top)nav.current.scrollTop+=r.top-n.top;else if(r.bottom>n.bottom)nav.current.scrollTop+=r.bottom-n.bottom},[actual])
  const total=booksReady&&books.every(b=>b.noteCount!==undefined)?books.reduce((sum,b)=>sum+b.noteCount!,0):null
  return <><header><span>{t('notesNotebooks')}</span><button className="paper-books-toggle" aria-label={t('paperCollapseBooks')} title={t('paperCollapseBooks')} aria-expanded={true} aria-controls="paper-notebook-list" onClick={collapse}><PanelLeftClose size={19}/></button></header>
    <button aria-current={!trash&&!favorites&&selected===undefined?'page':undefined} disabled={disabled} onClick={()=>choose()}><BookOpen size={16}/><span className="paper-notebook-name">{t('paperAll')}</span>{total!==null&&<small>{total}</small>}</button>
    <button aria-current={favorites?'page':undefined} disabled={disabled} onClick={openFavorites}><Star size={16}/><span className="paper-notebook-name">{t('findFavorites')}</span></button>
    <p>{t('paperMyBooks')}</p><nav ref={nav}>{books.map(book=><div key={book.notebookId} draggable={!disabled} onDragStart={e=>{dragged.current=book.notebookId;e.dataTransfer.setData('application/x-fatfish-book',book.notebookId);e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>dragged.current=null} onDragOver={e=>{if(dragged.current){e.preventDefault();e.dataTransfer.dropEffect='move'}}} onDrop={e=>{e.preventDefault();const from=dragged.current;dragged.current=null;if(!from||from===book.notebookId)return;const ids=books.map(b=>b.notebookId),at=ids.indexOf(book.notebookId);reorder([...ids.filter(id=>id!==from).slice(0,at),from,...ids.filter(id=>id!==from).slice(at)])}} data-note-book={actual===book.notebookId} title={actual===book.notebookId?t('bookCurrentNote'):undefined}><RowMenu label={t('rowActionsLabel',{title:notebookTitle(book,t)})} actions={actions(book)} reveal="interaction"><button title={notebookTitle(book,t)} aria-label={notebookTitle(book,t)} aria-current={!trash&&(selected===book.notebookId||selected===null&&book.isDefault)?'page':undefined} disabled={disabled} onClick={()=>choose(book.notebookId)}><Notebook size={16}/><span className="paper-notebook-name">{notebookTitle(book,t)}</span>{book.isDefault&&<span className="paper-default-badge">{t('notesDefaultBadge')}</span>}{book.noteCount!==undefined&&<small className="paper-notebook-count">{book.noteCount}</small>}</button></RowMenu></div>)}</nav>
    <footer><button disabled={disabled} onClick={manage}><Settings size={16}/>{t('notesManageBooks')}</button><button disabled={disabled} aria-current={trash?'page':undefined} onClick={openTrash}><Trash2 size={16}/>{t('notesTrash')}</button></footer>
  </>
}
