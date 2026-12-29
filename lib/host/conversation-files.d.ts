import type { AttachmentStore, FileAttachmentRef, ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { CaptureRead } from '../notes/capture.js';
import { type CaptureMaterial } from '../contracts/notes.js';
export type WorkspaceFileService = Pick<import('@deepseek-ai/dsh-api-workspace-files').WorkspaceFiles, 'scopeOf' | 'stat' | 'readBytes'>;
export interface ConversationFileServices {
    llm?: () => import('@deepseek-ai/dsh-llm').LlmRuntime | undefined;
    attachments?: () => AttachmentStore | undefined;
    workspaceFiles?: () => WorkspaceFileService | undefined;
}
export type MaterialReference = {
    kind: 'upload';
    ref: FileAttachmentRef;
} | {
    kind: 'image';
    ref: ImageAttachmentRef;
} | {
    kind: 'delivery';
    path: string;
    version?: string;
};
export declare class ConversationFiles {
    private services;
    constructor(services?: ConversationFileServices);
    describe(sessionId: string, transcript: Pick<CaptureRead, 'materials' | 'materialReferences'>, signal: AbortSignal): Promise<void>;
    read(sessionId: string, material: CaptureMaterial, ref: MaterialReference, signal: AbortSignal, progress?: (bytes: number) => void): Promise<Buffer>;
}
export declare const materialName: (path: string, fallback: string) => string;
