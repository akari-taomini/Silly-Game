// TauriTavern public host contract; keep native internals behind the host.
const hostCompat = {
    contextGetter: null,
    connectionService: null,
    preparing: null,
    profileError: '',
    hiddenProfiles: 0,
};
const activeCompanionRequests = new Set();
const characterDataCache = new Map();
const linkedWorldbooks = new Map();
function isTauriTavern() {
    return window.__TAURI_RUNNING__ === true || !!window.__TAURITAVERN__;
}
function deadline(promise, ms, message) {
    let timer;
    return Promise.race([
        Promise.resolve(promise),
        new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(message)), ms);
        }),
    ]).finally(() => clearTimeout(timer));
}
async function waitForNativeHost() {
    if (!isTauriTavern()) return;
    const ready = window.__TAURITAVERN__?.ready ?? window.__TAURITAVERN_MAIN_READY__;
    if (ready) await deadline(ready, 15000, 'Tauri Tavern 初始化尚未完成，请稍后重新打开小游戏。');
}
async function prepareCompanionHost() {
    if (hostCompat.preparing) return hostCompat.preparing;
    hostCompat.preparing = (async () => {
        await waitForNativeHost();
        if (!getSTContext()) {
            const mod = await deadline(import('/scripts/st-context.js'), 10000, '酒馆接口加载超时');
            hostCompat.contextGetter = mod.getContext || mod.default;
        }
        if (!getSTContext()?.ConnectionManagerRequestService && !hostCompat.connectionService) {
            const mod = await deadline(import('/scripts/extensions/shared.js'), 10000, '陪玩连接服务加载超时');
            hostCompat.connectionService = mod.ConnectionManagerRequestService || null;
        }
    })().finally(() => {
        hostCompat.preparing = null;
    });
    return hostCompat.preparing;
}
async function hostJson(path, body) {
    await waitForNativeHost();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
        // Dynamic window.fetch preserves the TT route interceptor and receiver.
        const response = await window.fetch(path, {
            method: 'POST',
            headers: await getSTRequestHeaders(),
            body: JSON.stringify(body),
            signal: controller.signal,
        });
        if (!response.ok) throw new Error(`读取酒馆数据失败（${response.status}）`);
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}
function companionErrorMessage(error) {
    let current = error;
    for (let i = 0; i < 5 && current?.cause; i++) current = current.cause;
    const message = String(current?.message || current || '未知错误');
    if (/Text Completion|textgenerationwebui/i.test(message))
        return 'Tauri Tavern 当前不支持此文本补全配置，请选择聊天补全配置。';
    if (/Connection Manager is not available/i.test(message))
        return '请先在酒馆扩展管理中启用 Connection Manager（连接管理器）。';
    if (/profile not found|could not find profile/i.test(message)) return '已保存的 API 连接配置不存在，请重新选择。';
    if (/401|403|unauthorized|invalid.*key|bad credentials/i.test(message))
        return 'API 鉴权失败，请在酒馆 API 设置里检查密钥和访问权限。';
    if (/429|rate.?limit/i.test(message)) return 'API 请求过于频繁，请降低陪玩请求速率。';
    if (/timeout|timed out|超时|abort/i.test(message)) return '陪玩请求超时或已取消，请检查网络与 API。';
    if (/fetch|network|connect|API request failed/i.test(message))
        return '陪玩 API 连接失败，请先确认同一连接配置能在酒馆正常出字。';
    // Do not put arbitrary provider payloads, URLs or credentials in the UI.
    return '陪玩请求失败，请检查连接配置、模型及 API 服务状态。';
}
function linkedWorldName(character) {
    return character?.data?.extensions?.world || character?.extensions?.world || '';
}

function updateNativeViewport(snapshot) {
    if (!isTauriTavern()) return;
    const vv = window.visualViewport;
    const viewport = snapshot?.viewport;
    const height = Math.max(160, viewport?.height || vv?.height || window.innerHeight || 640);
    const root = document.documentElement;
    const set = (key, value) => {
        if (root.style.getPropertyValue(key) !== value) root.style.setProperty(key, value);
    };
    set('--stgc-visible-height', `${height}px`);
    set('--stgc-visible-top', `${viewport?.top ?? vv?.offsetTop ?? 0}px`);
    if (snapshot?.safeInsets) {
        for (const side of ['top', 'right', 'bottom', 'left'])
            set(`--stgc-safe-${side}`, `${snapshot.safeInsets[side] || 0}px`);
    }
}
function expireCompanionRequests() {
    for (const request of activeCompanionRequests) if (Date.now() >= request.expiresAt) request.expire();
}

function getSTContext() {
    try {
        return (
            window.SillyTavern?.getContext?.() ||
            window.TavernAI?.getContext?.() ||
            hostCompat.contextGetter?.() ||
            null
        );
    } catch {
        return null;
    }
}

function getExtensionSettings() {
    const context = getSTContext();
    const settings = context?.extensionSettings;
    if (!settings) return null;
    if (!settings[EXTENSION_SETTINGS_KEY]) {
        settings[EXTENSION_SETTINGS_KEY] = { ...DEFAULT_EXTENSION_SETTINGS };
    } else {
        if (typeof settings[EXTENSION_SETTINGS_KEY].launcherEnabled !== 'boolean') {
            settings[EXTENSION_SETTINGS_KEY].launcherEnabled = DEFAULT_EXTENSION_SETTINGS.launcherEnabled;
        }
        if (typeof settings[EXTENSION_SETTINGS_KEY].checkOnStartup !== 'boolean') {
            settings[EXTENSION_SETTINGS_KEY].checkOnStartup =
                typeof settings[EXTENSION_SETTINGS_KEY].autoUpdate === 'boolean'
                    ? settings[EXTENSION_SETTINGS_KEY].autoUpdate
                    : DEFAULT_EXTENSION_SETTINGS.checkOnStartup;
        }
        if (typeof settings[EXTENSION_SETTINGS_KEY].updateAvailable !== 'boolean') {
            settings[EXTENSION_SETTINGS_KEY].updateAvailable = false;
        }
        if (!Number.isFinite(settings[EXTENSION_SETTINGS_KEY].lastUpdateCheck)) {
            settings[EXTENSION_SETTINGS_KEY].lastUpdateCheck = DEFAULT_EXTENSION_SETTINGS.lastUpdateCheck;
        }
    }
    return settings[EXTENSION_SETTINGS_KEY];
}

function saveExtensionSettings() {
    try {
        getSTContext()?.saveSettingsDebounced?.();
    } catch {
        // SillyTavern API may not be ready yet; local fallback still works.
    }
}

async function getSTRequestHeaders() {
    try {
        const ctx = getSTContext();
        if (typeof ctx?.getRequestHeaders === 'function') return ctx.getRequestHeaders();
        const core = await import('/script.js');
        return core.getRequestHeaders?.() || { 'Content-Type': 'application/json' };
    } catch {
        return { 'Content-Type': 'application/json' };
    }
}
