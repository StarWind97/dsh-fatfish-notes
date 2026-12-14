import type {} from '@deepseek-ai/dsh-api-workspace-files'
import type {} from '@deepseek-ai/dsh-attachment'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type {} from '@deepseek-ai/dsh-workspace'
import type {} from '@deepseek-ai/dsh-api-session-controller'
import type {} from '@deepseek-ai/dsh-api-settings-controller'
import { createApplication } from './host/application.js'
import { injectHostRoutes } from './host/host-routes.js'
import { registerNoteTools } from './host/note-tools.js'
import { dataDirectory } from './storage/paths.js'
import { ownApplication, PLUGIN_NAME } from './host/plugin-identity.js'
import { pickHostFolder } from './host/folder-picker.js'
import {enableStandalone} from './host/standalone-window.js'

export const name=PLUGIN_NAME
export const inject=['tools']
export async function apply(ctx:Context):Promise<void>{
  const dir=dataDirectory()
  const app = await ownApplication(ctx, dir, () => createApplication({
    dir,
    conversation: () => ctx.get('sessionController'),
    llm: () => ctx.get('llm'),
    defaultModel: async () => (await ctx.get('modelController')?.catalog())?.default,
    workspaces: () => ctx.get('workspaceRegistry'),
    attachments: () => ctx.get('attachments'),
    workspaceFiles: () => ctx.get('workspaceFiles'),
    pickFolder: signal => pickHostFolder(ctx.get('directoryPicker'), signal),
  }))
  await enableStandalone(app,dir)
  ctx.effect(()=>registerNoteTools(ctx.tools,app.notes),'notes tools')
  injectHostRoutes(ctx,app)
}
