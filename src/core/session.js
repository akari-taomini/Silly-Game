// A newly selected game is not saveable until its renderer has actually mounted.
// This also cancels an older async opening of the same game.
let mounted = null;
let visitId = 0;
let saveIndicator = null;
let writing = null;
function recordWrite(key) {
    if (writing?.key === key) writing.done = true;
    if (mounted?.key === key) showSaveStatus(drafts.has(key) ? 'draft' : 'saved');
}
function persistCurrentGame(flush = true) {
    const entry = mounted;
    if (!entry || entry.id !== state.currentGame || !state[entry.field]) {
        if (flush) void flushNativeBackup();
        return false;
    }
    const transaction = { key: entry.key, done: false };
    writing = transaction;
    try {
        entry.save(state[entry.field]);
        if (transaction.done) {
            gameStorage.setItem(RECENT_KEY, JSON.stringify({ id: entry.id, at: Date.now() }));
        } else showSaveStatus('error');
    } catch {
        showSaveStatus('error');
        return false;
    } finally {
        writing = null;
        if (flush) void flushNativeBackup();
    }
    return transaction.done;
}
function cleanupGame() {
    visitId++;
    const dispose = state.cleanup;
    const entry = mounted;
    state.cleanup = null;
    try {
        // Release timers and AI turns before the final synchronous write.
        dispose?.();
    } finally {
        if (entry && !persistCurrentGame(false)) notify('未能记录本局进度，保留上一次存档。', 'Silly Game');
        mounted = null;
        saveIndicator = null;
        if (state.characterCompanionTimer) clearInterval(state.characterCompanionTimer);
        if (state.doudizhuTimer) clearTimeout(state.doudizhuTimer);
        state.characterCompanionTimer = state.doudizhuTimer = null;
        if (entry || dispose) void flushNativeBackup();
    }
}
