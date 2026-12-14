import type { ModelCatalogSelection } from '@deepseek-ai/dsh-api-settings-controller/types';
import type { SessionWireEvent } from '@deepseek-ai/dsh-api-session-controller';
import type { NoteJob, NoteStage } from '../contracts/notes.js';
import type { NoteModel } from '../notes/enrichment.js';
import type { NoteRepository } from '../notes/repository.js';
import type { NoteConversationController } from './note-conversation.js';
import type { ConversationFileServices } from './conversation-files.js';
import { type T } from '../domain/localization.js';
declare module '@deepseek-ai/dsh-llm/types' {
    interface LlmRequestPurposeMap {
        'fatfish-notes-metadata': true;
    }
}
export interface NoteModelServices extends ConversationFileServices {
    defaultModel?: () => Promise<ModelCatalogSelection | undefined>;
}
export declare function inspectNoteTurns(events: readonly SessionWireEvent[], requestIds: string[]): {
    active: string[];
    ended: string[];
};
/** Auxiliary requests use the Host's configured model and frozen note assets.
 * No prompt(), tools, hidden session or current conversation messages are used. */
export declare class NoteModelBridge implements NoteModel {
    private readonly provider;
    private readonly repository;
    private readonly services;
    readonly auxiliary = true;
    constructor(provider: () => NoteConversationController | undefined, repository: NoteRepository, services?: NoteModelServices);
    inspect(): Promise<{
        active: string[];
        ended: string[];
    }>;
    private selection;
    dispatch(job: Pick<NoteJob, 'sessionId'>, stage: NoteStage, prompt: string, signal: AbortSignal, t?: T): Promise<import("../contracts/notes.js").NoteStageResult>;
}
