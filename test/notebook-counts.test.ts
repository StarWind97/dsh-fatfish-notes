import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NotebookNavigation } from '../src/client/paper/NotebookNavigation.js'
import { NotesController } from '../src/client/notes-controller.js'
import type { Api } from '../src/client/api.js'
import { translator } from '../src/domain/localization.js'

test('navigation hides unknown totals, including failures, and displays a confirmed empty library', () => {
  const noop = () => {}
  for (const language of ['zh','en'] as const) {
    const render = (booksReady: boolean) => renderToStaticMarkup(createElement(NotebookNavigation, {
      booksReady, books: [], selected: undefined, favorites:false, disabled:false, trash:false,
      t:translator(language), reorder:noop, actions:()=>[], collapse:noop, choose:noop, manage:noop,
      openTrash:noop, openFavorites:noop,
    }))
    assert.doesNotMatch(render(false), /<small>/)
    assert.match(render(true), /<small>0<\/small>/)
  }
})

test('independent list and count requests survive failure, retry, and a late response from a previous library', async t => {
  const pending: Array<{resolve:(value:unknown)=>void;reject:()=>void}> = []
  const api = (async (path: string) => {
    if(path==='/notes/notebooks') return new Promise((resolve,reject)=>pending.push({resolve,reject}))
    if(path==='/notes/draft-recovery') return {failed:[],recovered:[]}
    if(path==='/notes') return {items:[{noteId:'note'}]}
    throw Error('unexpected call')
  }) as unknown as Api
  const controller = new NotesController(api,{startTab:'overview'})
  t.after(()=>controller.dispose())
  const tick = () => new Promise<void>(resolve=>setImmediate(resolve))
  const state = controller.getSnapshot
  const first = controller.refresh()
  await tick()
  assert.equal(state().items.length,1)
  assert.equal(state().booksReady,false)
  pending.shift()!.resolve({notebooks:[{noteCount:9}]})
  await first
  assert.equal(state().booksReady,true)
  const failing = controller.refresh()
  pending.shift()!.reject()
  await failing
  assert.equal(state().listError,true)
  assert.equal(state().booksReady,false)
  await controller.refresh(true,false,false)
  pending.shift()!.resolve({notebooks:[]})
  await tick()
  assert.equal(state().booksReady,true)
  assert.equal(state().listError,false)
  const late = controller.refresh()
  controller.switched()
  assert.equal(state().booksReady,false)
  await tick()
  assert.equal(pending.length,2)
  pending.pop()!.resolve({notebooks:[{noteCount:3}]})
  await tick()
  pending.shift()!.resolve({notebooks:[{noteCount:100}]})
  await late
  assert.equal(state().booksReady,true)
  assert.equal(state().notebooks[0]?.noteCount,3)
})
