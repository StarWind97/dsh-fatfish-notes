import type { NoteConversationController } from './note-conversation.js';
import { NotesApplication } from './notes.js';
import { PrivateWorkspaceSync, type PrivateWorkspaceSyncOptions } from '../private-workspace/sync.js';
import type { NoteModelServices } from './note-model.js';
import type { PersonalState } from '../contracts/personal.js';
import { EditCoordinator } from './edit-coordinator.js';
import { WorkspaceBooks } from './workspace-books.js';
import { WorkspaceChanges } from './workspace-changes.js';
import { SharedAppearance } from './appearance.js';
import type { WorkspaceRegistry } from '@deepseek-ai/dsh-workspace';
export interface ApplicationOptions extends NoteModelServices {
    dir: string;
    conversation?: () => NoteConversationController | undefined;
    workspaces?: () => Pick<WorkspaceRegistry, 'list'> | undefined;
    pickFolder?: (signal?: AbortSignal) => Promise<string | null>;
    personal?: Pick<PrivateWorkspaceSyncOptions, 'gateway' | 'gitRunner' | 'remoteForTest' | 'batchMs' | 'retryMs' | 'initialNotes'>;
}
export declare class NotebookApplication {
    private readonly options;
    readonly notes: NotesApplication;
    readonly backup: PrivateWorkspaceSync;
    readonly workspace: EditCoordinator;
    readonly workspaceBooks: WorkspaceBooks;
    readonly changes: WorkspaceChanges;
    readonly appearance: SharedAppearance;
    requireWindowIdentity: boolean;
    openWindow: ((noteId?: string) => Promise<{
        ok: true;
        focused: boolean;
        reused: boolean;
    }>) | undefined;
    closeWindowService: (() => Promise<void>) | undefined;
    constructor(options: ApplicationOptions);
    workspaceRequest(path: string, input: unknown): Promise<import("../contracts/workspace.js").WorkspaceState>;
    changeLocation<T>(work: () => Promise<T>): Promise<T>;
    appearanceRequest(path: string, input: unknown, signal: AbortSignal): import("../contracts/appearance.js").AppearanceState | Promise<import("../contracts/appearance.js").AppearanceState>;
    personalState(): PersonalState;
    workspaceBook(input: unknown): Promise<{
        ok: true;
        notebookId: string | null;
    }>;
    sessionContext(input: unknown): Promise<{
        ok: true;
        workspace: {
            id: string;
            title: string;
        } | null;
        notebookId: string | null;
    }>;
    pickFolder(signal?: AbortSignal): Promise<{
        ok: true;
        folder: string | null;
    }>;
    close(): Promise<void>;
}
export declare function createApplication(options: ApplicationOptions): Promise<NotebookApplication>;
