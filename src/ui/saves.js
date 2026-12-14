function showSaveStatus(kind) {
    if (!saveIndicator || saveIndicator.dataset.status === kind) return;
    const words = { saved: '已保存', draft: '暂存中', error: '保存失败', loading: '存档' };
    saveIndicator.dataset.status = kind;
    saveIndicator.textContent = words[kind];
}
function saveButton() {
    const button = el('button', { class: 'sg-save', type: 'button', 'aria-label': '存档管理', title: '存档管理' });
    saveIndicator = button;
    showSaveStatus('loading');
    button.addEventListener('click', () => {
        if (button === saveIndicator && mounted) openSaves(mounted);
    });
    return button;
}
function stamp(ms) {
    const date = new Date(ms);
    const two = (n) => String(n).padStart(2, '0');
    return Number.isFinite(date.valueOf())
        ? date.getMonth() + 1 + '月' + date.getDate() + '日 ' + two(date.getHours()) + ':' + two(date.getMinutes())
        : '';
}
function openSaves(entry) {
    const root = ensureRoot();
    const slot = 'silly-game:manual:v1:' + entry.id;
    const sheet = el('dialog', { class: 'sg-sheet', 'aria-label': '存档管理' });
    const note = el('div', { class: 'sg-note', role: 'status' });
    const summary = el('div', { class: 'sg-summary' });
    const close = el('button', { type: 'button', class: 'sg-action', text: '返回游戏' });
    const retry = el('button', { type: 'button', class: 'sg-action', text: '立即保存' });
    const pin = el('button', { type: 'button', class: 'sg-action', text: '留一份手动存档' });
    const restore = el('button', { type: 'button', class: 'sg-action', text: '读取手动存档' });
    function refresh() {
        const prev = readRecord(slot);
        restore.disabled = !prev?.value;
        summary.textContent = prev?.value ? '手动存档 · ' + stamp(prev.at) : '还没有手动存档';
        note.textContent = drafts.has(entry.key)
            ? '本机写入失败。这局仅在当前页面暂存，请释放空间后重试，先别刷新。'
            : '关闭游戏或返回大厅时自动保存。手动存档单独保留，不会随进度更新。';
    }
    const dismiss = () => {
        sheet.close();
        sheet.remove();
    };
    sheet.addEventListener('close', () => sheet.remove());
    // Keep game keyboard shortcuts from consuming Enter, Space and arrow keys in the dialog.
    const shield = (event) => {
        if (!sheet.open) return;
        if (event.key === 'Escape') dismiss();
        event.stopPropagation();
    };
    window.addEventListener('keydown', shield, true);
    sheet.addEventListener('close', () => window.removeEventListener('keydown', shield, true), { once: true });
    sheet.addEventListener('click', (e) => {
        if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top) dismiss();
    });
    close.addEventListener('click', dismiss);
    retry.addEventListener('click', () => {
        const ok = persistCurrentGame();
        refresh();
        if (!ok) note.textContent = '当前状态无法保存，已保留上一次存档。';
        else if (!drafts.has(entry.key)) note.textContent = '已保存到本机 · ' + stamp(Date.now());
    });
    pin.addEventListener('click', () => {
        if (readRecord(slot) && !window.confirm('替换上一份手动存档？')) return;
        if (entry !== mounted || !persistCurrentGame()) {
            note.textContent = '本次保存失败。';
            return;
        }
        const value = readRecord(entry.key);
        if (!value) return;
        try {
            gameStorage.setItem(slot, JSON.stringify({ at: Date.now(), value }));
            refresh();
            note.textContent = '手动存档已保存。';
            void flushNativeBackup();
        } catch {
            note.textContent = '没有足够空间写入手动存档，旧存档未变。';
        }
    });
    restore.addEventListener('click', () => {
        const saved = readRecord(slot);
        if (!saved?.value || mounted !== entry || !window.confirm('用手动存档替换当前进度？')) return;
        dismiss();
        cleanupGame();
        state[entry.field] = null;
        gameStorage.setItem(entry.key, JSON.stringify(saved.value));
        void openGame(entry.id);
    });
    sheet.append(el('h2', { text: entry.name + ' · 存档' }), note, retry, summary, pin, restore, close);
    refresh();
    root.append(sheet);
    sheet.showModal();
}
