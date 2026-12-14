function getViewportSize() {
    return {
        width: Math.max(window.innerWidth || 360, 240),
        height: Math.max(window.innerHeight || 640, 240),
    };
}

function getLauncherSize() {
    const launcher = document.getElementById(`${APP_ID}-launcher`);
    if (!launcher) return { width: 48, height: 48 };
    const rect = launcher.getBoundingClientRect();
    return {
        width: Math.max(rect.width || 48, 48),
        height: Math.max(rect.height || 48, 48),
    };
}

function clampLauncherPosition(x, y) {
    const viewport = getViewportSize();
    const size = getLauncherSize();
    const margin = 8;
    return {
        x: Math.min(Math.max(x, margin), Math.max(margin, viewport.width - size.width - margin)),
        y: Math.min(Math.max(y, margin), Math.max(margin, viewport.height - size.height - margin)),
    };
}

function getStoredLauncherPosition(key = LAUNCHER_POSITION_KEY) {
    try {
        const raw = gameStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!Number.isFinite(parsed?.x) || !Number.isFinite(parsed?.y)) return null;
        return { x: parsed.x, y: parsed.y, ...(['left', 'right'].includes(parsed.edge) ? { edge: parsed.edge } : {}) };
    } catch {
        return null;
    }
}

function setLauncherPosition(x, y, save = true) {
    const launcher = document.getElementById(`${APP_ID}-launcher`);
    if (!launcher) return;
    const position = clampLauncherPosition(x, y);
    launcher.style.left = `${position.x}px`;
    launcher.style.top = `${position.y}px`;
    launcher.style.right = 'auto';
    launcher.style.bottom = 'auto';
    if (save) {
        try {
            gameStorage.setItem(LAUNCHER_POSITION_KEY, JSON.stringify(position));
        } catch {
            /* localStorage unavailable: position still works for this session */
        }
    }
}

function resetLauncherPosition() {
    const viewport = getViewportSize();
    const size = getLauncherSize();
    setLauncherPosition(viewport.width - size.width - 18, viewport.height - size.height - 118);
}

function isLauncherHidden() {
    const settings = getExtensionSettings();
    if (settings) return settings.launcherEnabled === false;
    try {
        return gameStorage.getItem(LAUNCHER_HIDDEN_KEY) === '1';
    } catch {
        return false;
    }
}

function setLauncherHidden(hidden, persist = true) {
    const launcher = document.getElementById(`${APP_ID}-launcher`);
    if (launcher) {
        launcher.classList.toggle('is-hidden', hidden);
        launcher.setAttribute('aria-hidden', hidden ? 'true' : 'false');
        launcher.tabIndex = hidden ? -1 : 0;
    }
    const restore = document.getElementById(`${APP_ID}-restore`);
    if (restore) restore.classList.toggle('show', hidden);

    const settings = getExtensionSettings();
    if (settings && settings.launcherEnabled !== !hidden) {
        settings.launcherEnabled = !hidden;
        if (persist) saveExtensionSettings();
    }
    if (persist) {
        try {
            gameStorage.setItem(LAUNCHER_HIDDEN_KEY, hidden ? '1' : '0');
        } catch {
            /* ignore */
        }
    }
    updateExtensionSettingsUI();
}

function toggleLauncherHidden() {
    setLauncherHidden(!isLauncherHidden());
}

function setRestorePosition(x, y, save = true, dock = save) {
    const handle = document.getElementById(APP_ID + '-restore');
    if (!handle) return;
    const viewport = getViewportSize();
    const position = {
        x: dock
            ? x + 9 < viewport.width / 2
                ? -6
                : viewport.width - 12
            : Math.min(Math.max(x, 0), Math.max(0, viewport.width - 18)),
        y: Math.min(Math.max(y, 8), Math.max(8, viewport.height - 40 - 8)),
    };
    handle.dataset.edge = position.x < viewport.width / 2 ? 'left' : 'right';
    handle.style.left = position.x + 'px';
    handle.style.top = position.y + 'px';
    if (save) {
        try {
            gameStorage.setItem(RESTORE_POSITION_KEY, JSON.stringify({ ...position, edge: handle.dataset.edge }));
        } catch {
            /* session only */
        }
    }
}

// Both floating controls use the same pointer lifecycle; dragging never opens a game.
function bindFloatingDrag(control, setPosition) {
    let drag = null;
    let suppressClick = false;
    control.addEventListener('pointerdown', (event) => {
        if (drag || event.isPrimary === false || event.button !== 0) return;
        const rect = control.getBoundingClientRect();
        suppressClick = false;
        drag = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            left: rect.left,
            top: rect.top,
            moved: false,
        };
        control.setPointerCapture?.(event.pointerId);
    });
    control.addEventListener('pointermove', (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x,
            dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 6) return;
        drag.moved = true;
        control.classList.add('is-dragging');
        setPosition(drag.left + dx, drag.top + dy, false);
        event.preventDefault();
    });
    const finish = (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        suppressClick = drag.moved || event.type !== 'pointerup';
        if (drag.moved) {
            setPosition(parseFloat(control.style.left), parseFloat(control.style.top));
        }
        drag = null;
        control.classList.remove('is-dragging');
        if (control.hasPointerCapture?.(event.pointerId)) control.releasePointerCapture(event.pointerId);
    };
    control.addEventListener('pointerup', finish);
    control.addEventListener('pointercancel', finish);
    control.addEventListener('lostpointercapture', finish);
    control.addEventListener('click', (event) => {
        if (suppressClick && event.detail !== 0) {
            event.preventDefault();
            return;
        }
        openCenter();
    });
    control.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openCenter();
        }
    });
}

function injectLauncher() {
    if (document.getElementById(`${APP_ID}-launcher`)) return;

    const launcher = el('div', {
        id: `${APP_ID}-launcher`,
        class: 'stgc-launcher',
        role: 'button',
        tabindex: '0',
        title: 'Silly Game',
        'aria-label': '打开 Silly Game',
    });
    launcher.innerHTML =
        '<svg class="stgc-launcher-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10a4 4 0 0 1 3.8 2.8l1.1 4a3 3 0 0 1-5.7 1.8L15 14H9l-1.2 2.6a3 3 0 0 1-5.7-1.8l1.1-4A4 4 0 0 1 7 8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 10.5v4M6 12.5h4M16.5 11.5h.01M19 14h.01" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

    bindFloatingDrag(launcher, setLauncherPosition);

    const restore = el('div', {
        id: `${APP_ID}-restore`,
        class: 'stgc-restore-handle',
        role: 'button',
        tabindex: '0',
        title: '打开 Silly Game · 可拖动',
        'aria-label': '打开 Silly Game，拖动可移动收纳把手',
        text: '',
    });
    // 收纳状态本身是持久设置：点小把手只打开 Silly Game，不自动把小把手恢复成悬浮球。
    // 只有在酒馆扩展设置里重新勾选“显示 Silly Game 悬浮按钮”时，才恢复悬浮球。
    bindFloatingDrag(restore, setRestorePosition);
    document.body.append(launcher, restore);

    const stored = getStoredLauncherPosition();
    if (stored) setLauncherPosition(stored.x, stored.y, false);
    else {
        // Wait one frame so the launcher has a measurable size.
        requestAnimationFrame(resetLauncherPosition);
    }
    setLauncherHidden(isLauncherHidden());
    const restorePosition = getStoredLauncherPosition(RESTORE_POSITION_KEY);
    const viewport = getViewportSize();
    const restoreX =
        restorePosition?.edge === 'right'
            ? viewport.width
            : restorePosition?.edge === 'left'
              ? 0
              : (restorePosition?.x ?? 8);
    setRestorePosition(restoreX, restorePosition?.y ?? (viewport.height - 40) / 2, false, true);
}

function ensureRoot() {
    let root = document.getElementById(APP_ID);
    if (root) return root;

    root = el('div', {
        id: APP_ID,
        class: 'stgc-overlay',
        'aria-hidden': 'true',
    });

    root.addEventListener('click', (event) => {
        if (event.target === root) closeCenter();
    });

    if (isTauriTavern()) {
        root.dataset.stgcHost = 'tauri';
        root.setAttribute('data-tt-mobile-surface', 'fullscreen-window');
        updateNativeViewport();
    }
    document.body.append(root);
    applySillyGameUiSettings();
    return root;
}

function updateExtensionSettingsUI() {
    const settings = getExtensionSettings();
    const launcherCheckbox = document.getElementById('stgc_extension_launcher_enabled');
    if (launcherCheckbox) launcherCheckbox.checked = !isLauncherHidden();
    const startupCheckbox = document.getElementById('stgc_extension_check_startup');
    if (startupCheckbox && settings) startupCheckbox.checked = settings.checkOnStartup !== false;
    const versionLabel = document.getElementById('stgc_extension_version_label');
    if (versionLabel) versionLabel.textContent = `当前版本 v${CURRENT_VERSION}`;
    updateButtonText(settings?.updateAvailable ? '有新版本' : '检查更新');
}

function addExtensionSettingsPanel() {
    if (document.getElementById('stgc-extension-settings')) return true;
    const container = document.getElementById('extensions_settings2');
    if (!container) return false;

    const settings = getExtensionSettings();
    if (!settings) return false;

    const wrapper = document.createElement('div');
    wrapper.id = 'stgc-extension-settings';
    wrapper.innerHTML = `
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b>Silly Game</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <label class="checkbox_label" for="stgc_extension_launcher_enabled">
                    <input id="stgc_extension_launcher_enabled" type="checkbox" class="checkbox">
                    <small>显示 Silly Game 悬浮按钮</small>
                </label>
                <label class="checkbox_label" for="stgc_extension_check_startup">
                    <input id="stgc_extension_check_startup" type="checkbox" class="checkbox">
                    <small>进入酒馆时检查更新</small>
                </label>
                <div class="stgc-extension-update-row">
                    <span id="stgc_extension_version_label">当前版本 v${CURRENT_VERSION}</span>
                    <button type="button" class="menu_button stgc-extension-update-btn" data-stgc-update-button>
                        <i class="fa-solid fa-cloud-arrow-down" aria-hidden="true"></i>
                        <span>检查更新</span>
                    </button>
                </div>
                <small class="stgc-extension-note">
                    每次进入酒馆后台检查一次；发现新版本会提醒你并显示红点。更新需要你手动确认。
                </small>
            </div>
        </div>`;

    container.append(wrapper);
    const checkbox = wrapper.querySelector('#stgc_extension_launcher_enabled');
    checkbox.checked = settings.launcherEnabled !== false;
    checkbox.addEventListener('input', () => {
        const enabled = checkbox.checked;
        setLauncherHidden(!enabled, true);
    });
    const startupCheckbox = wrapper.querySelector('#stgc_extension_check_startup');
    startupCheckbox.checked = settings.checkOnStartup !== false;
    startupCheckbox.addEventListener('input', () => {
        settings.checkOnStartup = startupCheckbox.checked;
        saveExtensionSettings();
    });
    wrapper.querySelector('[data-stgc-update-button]').addEventListener('click', handleUpdateButtonClick);
    updateExtensionSettingsUI();
    return true;
}

function showLauncherSettings() {
    const root = ensureRoot();
    const existing = root.querySelector('.stgc-settings-dialog');
    if (existing) {
        existing.remove();
        return;
    }

    const dialog = el('div', {
        class: 'stgc-settings-dialog',
        role: 'dialog',
        'aria-label': 'Silly Game 悬浮按钮设置',
    });
    const box = el('div', { class: 'stgc-settings-box' });
    const header = el('div', { class: 'stgc-settings-header' });
    header.append(
        el('div', { class: 'stgc-title', text: '悬浮按钮' }),
        el('button', { class: 'stgc-btn stgc-btn-icon', type: 'button', text: '×', title: '关闭设置' }),
    );
    header.lastChild.addEventListener('click', () => dialog.remove());

    const currentHidden = isLauncherHidden();
    const row = el('div', { class: 'stgc-setting-row' });
    const copy = el('div', { class: 'stgc-setting-copy' });
    copy.append(
        el('div', { class: 'stgc-setting-name', text: '隐藏悬浮按钮' }),
        el('div', { class: 'stgc-setting-desc', text: '收纳后的小把手仍可拖动；点击打开游戏，Alt + G 可恢复悬浮球。' }),
    );
    const toggle = el('button', {
        class: `stgc-btn stgc-toggle ${currentHidden ? 'active' : ''}`,
        type: 'button',
        text: currentHidden ? '已隐藏' : '显示中',
    });
    toggle.addEventListener('click', () => {
        const hidden = !isLauncherHidden();
        setLauncherHidden(hidden);
        toggle.classList.toggle('active', hidden);
        toggle.textContent = hidden ? '已隐藏' : '显示中';
    });
    row.append(copy, toggle);

    const reset = el('button', { class: 'stgc-btn', type: 'button' });
    reset.innerHTML =
        '<i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i><span>恢复悬浮按钮默认位置</span>';
    reset.addEventListener('click', () => {
        resetLauncherPosition();
        setRestorePosition(8, (getViewportSize().height - 56) / 2);
    });

    const shortcut = el('div', {
        class: 'stgc-setting-note',
        text: '提示：悬浮球和收纳把手都支持手机、鼠标拖动，并分别记住位置；拖动不会打开游戏。',
    });
    box.append(header, row, reset, shortcut);
    dialog.append(box);
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.remove();
    });
    root.append(dialog);
}
