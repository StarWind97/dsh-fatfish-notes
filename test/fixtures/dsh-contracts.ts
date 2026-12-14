import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type {} from '@deepseek-ai/dsh-client-connection'
import type {} from '@deepseek-ai/dsh-client-locale'
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'

// Resolve the official service augmentations. No local DSH module declarations.
export type HostContracts = Pick<Context, 'tools' | 'webServer' | 'connection'>
export type DefineTool = typeof import('@deepseek-ai/dsh-tools').defineTool
export type CredentialReference = ReturnType<typeof import('@deepseek-ai/dsh-credentials').credentialRef>
