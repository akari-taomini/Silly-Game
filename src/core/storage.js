// Native snapshot is a backup of this extension only, not a replacement for
// browser storage. Never intercept the host's localStorage implementation.
const nativeBackup = { store: null, items: new Map(), timer: null, queue: Promise.resolve(), warned: false };
function ownStorageKey(key) {
    return /^(?:silly-game[:\-]|stgc-|st-mini-game-center:)/.test(key);
}
function scheduleNativeBackup() {
    if (!nativeBackup.store) return;
    clearTimeout(nativeBackup.timer);
    nativeBackup.timer = setTimeout(() => {
        void flushNativeBackup();
    }, 450);
}
function flushNativeBackup() {
    clearTimeout(nativeBackup.timer);
    if (!nativeBackup.store) return nativeBackup.queue;
    const value = { schema: 1, items: Object.fromEntries(nativeBackup.items), savedAt: Date.now() };
    // Serialize writes so an old slow write cannot overwrite new progress.
    nativeBackup.queue = nativeBackup.queue
        .then(() =>
            nativeBackup.store.setJson({
                namespace: 'silly-game',
                key: 'snapshot-v1',
                value,
            }),
        )
        .catch(() => {
            if (!nativeBackup.warned) {
                nativeBackup.warned = true;
                notify('游戏已写入网页存档，但 Tauri 本地备份失败。请检查应用存储空间。', 'Silly Game');
            }
        });
    return nativeBackup.queue;
}
async function initializeNativeBackup() {
    const store = window.__TAURITAVERN__?.api?.extension?.store;
    if (!store?.tryGetJson || !store?.setJson) return;
    try {
        const saved = await deadline(
            store.tryGetJson({ namespace: 'silly-game', key: 'snapshot-v1' }),
            8000,
            '备份读取超时',
        );
        const current = new Map();
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && ownStorageKey(key)) current.set(key, localStorage.getItem(key));
        }
        // Restore only when the whole extension storage is absent. Individual
        // absent keys may be deliberate resets and must not be resurrected.
        if (!current.size && saved?.found && saved.value?.schema === 1) {
            for (const [key, value] of Object.entries(saved.value.items || {})) {
                if (ownStorageKey(key) && typeof value === 'string') {
                    localStorage.setItem(key, value);
                    current.set(key, value);
                }
            }
        }
        nativeBackup.items = current;
        nativeBackup.store = store;
        scheduleNativeBackup();
    } catch {
        // A failed read must never overwrite an existing native backup.
        notify('Tauri 本地备份暂不可用，继续使用原有网页存档。', 'Silly Game');
    }
}

// A failed write must not make the next open silently fall back to an old board.
// Only progress gets this fallback. Settings callers still receive exceptions.
const drafts = new Map();
const RECENT_KEY = 'silly-game:recent:v1';
const gameStorage = {
    getItem(key) {
        if (drafts.has(key)) return drafts.get(key);
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    },
    setItem(key, value) {
        const data = String(value);
        const progress = gameKeys.has(key);
        try {
            if (localStorage.getItem(key) !== data) localStorage.setItem(key, data);
            drafts.delete(key);
        } catch (error) {
            if (!progress && key !== RECENT_KEY) throw error;
            const first = !drafts.has(key);
            drafts.set(key, data);
            if (progress && first) notify('进度暂存在当前页面，刷新前请点「暂存中」重试。', '本机存档写入失败');
        }
        if (progress) recordWrite(key);
        if (nativeBackup.store && ownStorageKey(key) && nativeBackup.items.get(key) !== data) {
            nativeBackup.items.set(key, data);
            scheduleNativeBackup();
        }
        return !drafts.has(key);
    },
    removeItem(key) {
        localStorage.removeItem(key);
        drafts.delete(key);
        if (nativeBackup.store && ownStorageKey(key)) {
            nativeBackup.items.delete(key);
            scheduleNativeBackup();
        }
    },
};
function readRecord(key) {
    try {
        const data = JSON.parse(gameStorage.getItem(key));
        return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
    } catch {
        return null;
    }
}
