import type { NoteRepository } from '../notes/repository.js';
import { type EditCoordinator } from './edit-coordinator.js';
/** One outstanding read per window. Waiting never holds a lease or the repository queue. */
export declare class WorkspaceChanges {
    private readonly workspace;
    private readonly repositoryId;
    private readonly timeoutMs;
    private readonly waiters;
    private readonly unsubscribe;
    private published;
    private pending;
    private closed;
    constructor(repository: Pick<NoteRepository, 'generation' | 'onChange' | 'coordinate'>, workspace: EditCoordinator, repositoryId: () => number | null, timeoutMs?: number);
    private wake;
    wait(input: unknown, signal: AbortSignal): Promise<{
        ok: true;
        changeSeq: number;
    }>;
    close(): void;
}
