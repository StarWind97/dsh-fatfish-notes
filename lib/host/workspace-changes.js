import { NotebookError } from '../domain/errors.js';
import { object } from '../notes/validation.js';
import { windowRequest } from './edit-coordinator.js';
/** One outstanding read per window. Waiting never holds a lease or the repository queue. */
export class WorkspaceChanges {
    workspace;
    repositoryId;
    timeoutMs;
    waiters = new Map();
    unsubscribe;
    published;
    pending = false;
    closed = false;
    constructor(repository, workspace, repositoryId, timeoutMs = 20_000) {
        this.workspace = workspace;
        this.repositoryId = repositoryId;
        this.timeoutMs = timeoutMs;
        this.published = repository.generation;
        this.unsubscribe = repository.onChange(() => {
            // onChange fires BEFORE a file is replaced. Coalesce a whole queue turn,
            // including multi-file updates, then allow readers to request committed data.
            if (this.pending || this.closed)
                return;
            this.pending = true;
            void repository.coordinate(() => {
                this.pending = false;
                this.published = repository.generation;
                this.wake();
            });
        });
    }
    wake() {
        for (const finish of this.waiters.values())
            finish();
    }
    async wait(input, signal) {
        const actor = windowRequest.getStore();
        if (!actor)
            throw new NotebookError('window_expired', '请重新打开笔记窗口', 409);
        const { changeSeq, repositoryId } = object(input);
        const check = () => {
            signal.throwIfAborted();
            this.workspace.surface(actor);
            if (this.closed || repositoryId !== this.repositoryId())
                throw new NotebookError('personal_repository_changed', '笔记库已切换，请重新打开插件', 409);
        };
        check();
        if (typeof changeSeq !== 'number' || !Number.isSafeInteger(changeSeq) || changeSeq < 0)
            throw new NotebookError('window_invalid', '窗口操作无效');
        if (changeSeq >= this.published) {
            await new Promise(resolve => {
                const finish = () => {
                    clearTimeout(timer);
                    signal.removeEventListener('abort', finish);
                    this.waiters.delete(actor.windowId);
                    resolve();
                };
                const timer = setTimeout(finish, this.timeoutMs);
                timer.unref();
                this.waiters.get(actor.windowId)?.();
                this.waiters.set(actor.windowId, finish);
                signal.addEventListener('abort', finish, { once: true });
            });
            check();
        }
        return { ok: true, changeSeq: this.published };
    }
    close() {
        this.closed = true;
        this.unsubscribe();
        this.wake();
    }
}
