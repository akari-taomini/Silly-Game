function openCenter() {
    if (document.getElementById(APP_ID)?.classList.contains('show')) return;
    cleanupGame();
    const root = ensureRoot();
    applySillyGameUiSettings();
    document.getElementById(`${APP_ID}-launcher`)?.classList.add('in-use');
    root.classList.add('show');
    root.setAttribute('aria-hidden', 'false');
    if (state.lastGame) openGame(state.lastGame);
    else renderHome();
}

function closeCenter() {
    if (!document.getElementById(APP_ID)?.classList.contains('show')) return;
    if (state.currentGame) state.lastGame = state.currentGame;
    else state.lastGame = null;

    cleanupGame();

    const root = document.getElementById(APP_ID);
    if (!root) return;
    root.classList.remove('show');
    document.getElementById(`${APP_ID}-launcher`)?.classList.remove('in-use');
    root.setAttribute('aria-hidden', 'true');
    state.currentGame = null;
}

function buildHeader({ back = false, title = 'Silly Game', settings = false } = {}) {
    const header = el('header', { class: 'stgc-header' });

    if (back) {
        const backBtn = el('button', {
            class: 'stgc-btn stgc-btn-quiet',
            type: 'button',
            title: '返回 Silly Game',
        });
        backBtn.innerHTML = svgTiny('back') + '<span>大厅</span>';
        backBtn.addEventListener('click', () => {
            renderHome();
        });
        header.append(
            backBtn,
            el('strong', { class: 'sg-game-title', html: artIcon(state.currentGame) + '<span>' + title + '</span>' }),
        );
    } else {
        header.append(el('div', { class: 'stgc-title', html: svgTiny('pad') + title }));
    }

    if (settings) {
        const settingsBtn = el('button', {
            class: 'stgc-btn stgc-btn-icon stgc-header-settings',
            type: 'button',
            title: '悬浮按钮设置',
            'aria-label': '悬浮按钮设置',
        });
        settingsBtn.innerHTML = svgTiny('settings');
        settingsBtn.addEventListener('click', showLauncherSettings);
        header.append(settingsBtn);
    }

    const closeBtn = el('button', {
        class: 'stgc-btn stgc-btn-icon',
        type: 'button',
        title: '关闭',
        'aria-label': '关闭 Silly Game',
    });
    closeBtn.innerHTML = svgTiny('close');
    closeBtn.addEventListener('click', closeCenter);
    if (back && catalog.get(state.currentGame)?.key) header.append(saveButton());
    header.append(closeBtn);

    return header;
}

async function openGame(game) {
    const entry = catalog.get(game);
    if (!entry) return;
    cleanupGame();
    const visit = ++visitId;
    state.currentGame = game;
    state.lastGame = game;

    const root = ensureRoot();
    root.innerHTML = '';

    const panel = el('section', {
        class: `stgc-panel stgc-game-panel${game === 'characterCompanion' ? ' stgc-companion-game-panel' : ''}`,
    });
    panel.dataset.game = game;
    panel.append(buildHeader({ back: true, title: entry.name }));

    const body = el('div', { class: 'stgc-game-body' });
    panel.append(body);
    root.append(panel);

    if (entry.companion) {
        body.append(el('div', { class: 'stgc-game-hint', text: '正在读取陪玩配置……' }));
        try {
            await prepareCompanionHost();
            const slots = getCharacterCompanionSettings().companionSlots || [];
            const indices = [
                ...new Set(slots.filter((slot) => slot.source === 'worldbook').map((slot) => slot.characterIndex)),
            ];
            await Promise.all(indices.map((index) => ensureCharacterData(index, { includeWorldbook: true })));
        } catch {
            notify('部分陪玩资料暂未就绪，可在角色陪玩页面重新读取。', 'Silly Game');
        }
        if (visit !== visitId || !body.isConnected || state.currentGame !== game) return;
        body.replaceChildren();
    }

    entry.render(body);
    if (entry.key && visit === visitId) {
        mounted = entry;
        persistCurrentGame(false);
    }
}
