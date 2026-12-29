import { createHash } from 'node:crypto';
import { basename, isAbsolute, resolve } from 'node:path';
import { ATTACHMENT_LIMIT } from '../contracts/notes.js';
import { NotebookError } from '../domain/errors.js';
async function deliveryReader(service, sessionId, signal) {
    signal.throwIfAborted();
    if (typeof service?.scopeOf !== 'function' || typeof service.stat !== 'function' || typeof service.readBytes !== 'function') {
        throw new NotebookError('conversation_unavailable', '宿主文件服务暂不可用', 503);
    }
    const scope = await service.scopeOf(sessionId, signal);
    signal.throwIfAborted();
    if (!scope || scope.sessionId !== sessionId)
        throw new NotebookError('capture_file_missing', '无法确定文件所属位置');
    if ('roots' in scope) {
        const root = Array.isArray(scope.roots) && scope.roots.length === 1 ? scope.roots[0] : undefined;
        if (root?.host?.kind !== 'local' || typeof root.rootDir !== 'string' || !isAbsolute(root.rootDir)) {
            throw new NotebookError('capture_file_missing', '无法确定文件所属位置');
        }
        const current = service;
        const location = (path) => ({ path: resolve(root.rootDir, path) });
        return {
            stat: (path) => current.stat(scope, location(path), signal),
            read: (path, offset, length) => current.readBytes(scope, location(path), { range: { offset, length } }, signal),
        };
    }
    if (typeof scope.workspaceRoot !== 'string' || !isAbsolute(scope.workspaceRoot)) {
        throw new NotebookError('capture_file_missing', '无法确定文件所属位置');
    }
    return {
        stat: (path) => service.stat(scope, path, signal),
        read: (path, offset, length) => service.readBytes(scope, path, { range: { offset, length } }, signal),
    };
}
export class ConversationFiles {
    services;
    constructor(services = {}) {
        this.services = services;
    }
    async describe(sessionId, transcript, signal) {
        // Resolve once per preview, then renew authorization for each actual download.
        let reader;
        for (const material of transcript.materials ?? []) {
            const ref = transcript.materialReferences?.get(material.id);
            if (ref?.kind !== 'delivery')
                continue;
            try {
                reader ??= deliveryReader(this.services.workspaceFiles?.(), sessionId, signal);
                const files = await reader;
                const stat = await files.stat(ref.path);
                signal.throwIfAborted();
                material.bytes = stat.bytes ?? null;
                material.available = Number.isSafeInteger(stat.bytes) && stat.bytes !== undefined && stat.bytes >= 0
                    && typeof stat.version === 'string' && stat.version.length > 0;
                ref.version = stat.version;
            }
            catch {
                signal.throwIfAborted();
                material.available = false;
            }
        }
    }
    async read(sessionId, material, ref, signal, progress) {
        if (!material.available || material.bytes === null)
            throw new NotebookError('capture_file_missing', `无法读取“${material.name}”，请取消选择该文件后重试`);
        if (material.bytes > ATTACHMENT_LIMIT)
            throw new NotebookError('attachment_limit', `“${material.name}”超过 100 MiB`);
        const chunks = [];
        let length = 0;
        const add = (b) => { signal.throwIfAborted(); length += b.length; if (length > material.bytes || length > ATTACHMENT_LIMIT)
            throw new NotebookError('capture_file_changed', '文件已变化，请重新选择'); chunks.push(Buffer.from(b)); progress?.(length); };
        if (ref.kind === 'delivery') {
            const files = await deliveryReader(this.services.workspaceFiles?.(), sessionId, signal);
            if (!ref.version)
                throw new NotebookError('capture_file_changed', '文件已变化，请重新选择');
            while (length < material.bytes) {
                const part = await files.read(ref.path, length, Math.min(2 * 1024 * 1024, material.bytes - length));
                if (part.version !== ref.version || part.offset !== length || !part.data.length)
                    throw new NotebookError('capture_file_changed', '文件读取期间发生变化，请重新选择');
                add(part.data);
            }
            if ((await files.stat(ref.path)).version !== ref.version)
                throw new NotebookError('capture_file_changed', '文件读取期间发生变化，请重新选择');
        }
        else {
            const store = this.services.attachments?.();
            if (!store)
                throw new NotebookError('conversation_unavailable', '宿主附件服务暂不可用');
            if (ref.kind === 'upload')
                for await (const b of store.readFileStream(ref.ref, signal))
                    add(b);
            else {
                const image = await store.readImage(ref.ref, signal);
                add(image.data);
            }
        }
        if (length !== material.bytes)
            throw new NotebookError('capture_file_changed', '附件内容不完整');
        const bytes = Buffer.concat(chunks, length);
        if (ref.kind !== 'delivery' && createHash('sha256').update(bytes).digest('hex') !== ref.ref.attachmentId.replace(/^sha256:/, ''))
            throw new NotebookError('capture_file_changed', '附件校验失败');
        return bytes;
    }
}
export const materialName = (path, fallback) => basename(path.replace(/\\/g, '/')) || fallback;
