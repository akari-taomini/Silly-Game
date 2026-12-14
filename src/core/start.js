function formatTime(seconds) {
    const mins = Math.floor(seconds / 60)
        .toString()
        .padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
}

// 对未来斗地主 / 五子棋 / 象棋 / 围棋接入保留一个轻量公共接口。
// 具体游戏只需要复用角色解析、卡片读取与后台生成能力。
window.SillyGameCharacterCompanion = {
    version: 2,
    getSettings: () => ({ ...getCharacterCompanionSettings() }),
    saveSettings: (patch) => saveCharacterCompanionSettings(patch),
    getActiveCharacterIndex,
    listCharacters: () =>
        listCharacterCompanionCharacters().map(({ c, index }) => ({
            index,
            name: c?.name || `角色 ${index + 1}`,
        })),
    resolveCharacter: () => resolveCharacterCompanion(),
    ensureCharacterData,
    generateAction: generateCharacterCompanionAction,
    generateDoudizhuAction: generateCharacterDoudizhuAction,
    getRateStatus: getCompanionRateStatus,
};

function initExtensionUI() {
    injectLauncher();
    const settings = getExtensionSettings();
    if (settings) setLauncherHidden(settings.launcherEnabled === false, false);

    let attempts = 0;
    const tryAddSettings = () => {
        if (addExtensionSettingsPanel() || attempts++ > 20) return;
        window.setTimeout(tryAddSettings, 250);
    };
    tryAddSettings();

    window.setTimeout(() => {
        void checkForSillyGameUpdate({ startup: true });
    }, 2500);
}

async function init() {
    if (isTauriTavern()) {
        try {
            await waitForNativeHost();
            await initializeNativeBackup();
        } catch {
            notify('Tauri 接口尚未就绪，小游戏先使用网页模式。', 'Silly Game');
        }
        updateNativeViewport();
        window.visualViewport?.addEventListener('resize', () => updateNativeViewport(), { passive: true });
        window.visualViewport?.addEventListener('scroll', () => updateNativeViewport(), { passive: true });
        try {
            await window.__TAURITAVERN__?.api?.layout?.subscribe(updateNativeViewport);
        } catch {
            /* visualViewport fallback */
        }
    }
    initExtensionUI();
    document.addEventListener(
        'keydown',
        (event) => {
            if (event.altKey && event.key.toLowerCase() === 'g') {
                event.preventDefault();
                event.stopPropagation();
                const launcher = document.getElementById(`${APP_ID}-launcher`);
                if (launcher?.classList.contains('is-hidden')) setLauncherHidden(false);
                else openCenter();
            }
        },
        true,
    );
    window.addEventListener('resize', () => {
        const launcher = document.getElementById(`${APP_ID}-launcher`);
        if (launcher) {
            setLauncherPosition(parseFloat(launcher.style.left) || 8, parseFloat(launcher.style.top) || 8);
        }
        const restore = document.getElementById(APP_ID + '-restore');
        if (restore)
            setRestorePosition(
                restore.dataset.edge === 'right' ? getViewportSize().width : 0,
                parseFloat(restore.style.top) || 8,
            );
    });

    // 切后台、刷新或关闭酒馆时，保存当前游戏并提交原生备份。
    window.addEventListener('pagehide', persistCurrentGame);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') persistCurrentGame();
        else {
            expireCompanionRequests();
            updateNativeViewport();
        }
    });

    console.log('[Silly Game] loaded');
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
    init();
}
