import { type NoteFiles } from './files.js';
/** Direct checks also cover missed watcher events. Keep potentially large JSON reads serial. */
export declare class RecordChecks {
    private readonly checked;
    clear(): void;
    private owner;
    owners(files: NoteFiles, paths: string[], deleted?: ReadonlySet<string>): Promise<string[]>;
}
