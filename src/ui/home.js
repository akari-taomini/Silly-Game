function renderHome() {
    cleanupGame();
    state.lastGame = null;
    state.currentGame = null;
    const root = ensureRoot();
    root.innerHTML = '';

    const panel = el('section', { class: 'stgc-panel stgc-home-panel' });
    const header = buildHeader({ title: 'Silly Game', settings: true });

    const appearanceRow = el('div', { class: 'stgc-game-appearance-settings' });
    appearanceRow.append(el('div', { class: 'stgc-game-appearance-title', text: '字体与可读性' }));
    const appearanceControls = el('div', { class: 'stgc-game-appearance-controls' });
    const uiSettings = getSillyGameUiSettings();
    const fontSelect = el('select', { class: 'text_pole stgc-appearance-select' });
    [
        ['system', '系统无衬线（推荐）'],
        ['st', '跟随酒馆字体'],
        ['serif', '宋体衬线'],
    ].forEach(([value, label]) => fontSelect.append(el('option', { value, text: label })));
    fontSelect.value = uiSettings.fontFamily;
    const fontSize = el('input', {
        class: 'text_pole stgc-appearance-size',
        type: 'number',
        min: '12',
        max: '20',
        step: '1',
        value: String(uiSettings.fontSize),
        'aria-label': 'Silly Game 字号',
    });
    const themeSelect = el('select', { class: 'text_pole stgc-appearance-select' });
    [
        ['follow', '跟随酒馆主题（默认）'],
        ['light', '强制白天：白底黑字'],
        ['dark', '强制夜间：黑底白字'],
    ].forEach(([value, label]) => themeSelect.append(el('option', { value, text: label })));
    themeSelect.value = uiSettings.themeMode;
    appearanceControls.append(
        themeSelect,
        fontSelect,
        el('span', { class: 'stgc-appearance-inline-label', text: '字号' }),
        fontSize,
    );
    appearanceRow.append(
        appearanceControls,
        el('small', {
            class: 'stgc-game-appearance-note',
            text: '文字与面板始终使用高对比度配色；跟随主题只负责随酒馆明暗变化，强制白天/夜间则固定为白底黑字或黑底白字。',
        }),
    );
    themeSelect.addEventListener('change', () => saveSillyGameUiSettings({ themeMode: themeSelect.value }));
    fontSelect.addEventListener('change', () => saveSillyGameUiSettings({ fontFamily: fontSelect.value }));
    fontSize.addEventListener('change', () => {
        const value = Math.min(20, Math.max(12, Number(fontSize.value) || 14));
        fontSize.value = String(value);
        saveSillyGameUiSettings({ fontSize: value });
    });

    const updateRow = el('div', { class: 'stgc-home-update-row' });
    const updateInfo = el('div', { class: 'stgc-home-update-info' }, [
        el('span', { class: 'stgc-home-update-version', text: `v${CURRENT_VERSION}` }),
        el('span', { class: 'stgc-home-update-text', text: '检查 Silly Game 更新' }),
    ]);
    const updateBtn = el('button', { class: 'stgc-btn stgc-home-update-btn', type: 'button' });
    updateBtn.setAttribute('data-stgc-update-button', '1');
    updateBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-down" aria-hidden="true"></i><span>检查更新</span>';
    updateBtn.addEventListener('click', handleUpdateButtonClick);
    updateRow.append(updateInfo, updateBtn);

    const appearance = el('details', { class: 'sg-preferences' });
    appearance.append(el('summary', { text: '显示与更新' }), appearanceRow, updateRow);
    panel.append(header, createLobby(), appearance);
    root.append(panel);
    if (getExtensionSettings()?.updateAvailable) appearance.open = true;
    updateButtonText('检查更新');
    panel.scrollTop = lobbyScroll;
    const tabs = panel.querySelector?.('.sg-tabs');
    if (tabs)
        tabs.scrollLeft = Math.max(
            0,
            (tabs.querySelector?.('[aria-pressed=true]')?.offsetLeft || 0) - tabs.clientWidth / 2,
        );
}
