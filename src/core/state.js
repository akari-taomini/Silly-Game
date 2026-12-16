const APP_ID = 'st-mini-game-center';
const LAUNCHER_POSITION_KEY = 'stgc-launcher-position-v1';
const LAUNCHER_HIDDEN_KEY = 'stgc-launcher-hidden-v1';
const RESTORE_POSITION_KEY = 'stgc-restore-position-v1';

const state = {
    currentGame: null,
    lastGame: null,
    cleanup: null,
    mines: null,
    game2048: null,
    sokoban: null,
    sudoku: null,
    spider: null,
    gomoku: null,
    puzzle15: null,
    tetris: null,
    go: null,
    waterSort: null,
    farm: null,
    cake: null,
    starPop: null,
    linkMatch: null,
    shikaku: null,
    chess: null,
    xiangqi: null,
    uno: null,
    match3: null,
    snake: null,
    pairs: null,
    bricks: null,
    fishing: null,
    pool: null,
    flight: null,
    reversi: null,
    halma: null,
    kitty: null,
    unoSession: 0,
    unoTimer: null,
    unoPenaltyTimer: null,
    chessAiTimer: null,
    xiangqiAiTimer: null,
    characterCompanion: null,
    characterCompanionTimer: null,
    doudizhu: null,
    doudizhuTimer: null,
    doudizhuSession: 0,
};

const EXTENSION_SETTINGS_KEY = 'silly-game';
const DEFAULT_EXTENSION_FOLDER = 'st-game-center';
const LOADED_SCRIPT_URL = document.currentScript?.src || '';
const CURRENT_VERSION = '2.6.0';
const DEFAULT_EXTENSION_SETTINGS = Object.freeze({
    launcherEnabled: true,
    checkOnStartup: true,
    lastUpdateCheck: 0,
    updateAvailable: false,
});
let updateCheckPromise = null;
let refreshFarmSeedRow = null;

const SILLY_GAME_UI_SETTINGS_KEY = 'silly-game-ui-v1';
const SILLY_GAME_UI_DEFAULTS = Object.freeze({ fontFamily: 'system', fontSize: 14, themeMode: 'follow' });
function getSillyGameUiSettings() {
    try {
        const raw = JSON.parse(gameStorage.getItem(SILLY_GAME_UI_SETTINGS_KEY) || 'null');
        const merged = { ...SILLY_GAME_UI_DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
        merged.fontFamily = ['st', 'system', 'serif'].includes(merged.fontFamily) ? merged.fontFamily : 'system';
        const n = Number(merged.fontSize);
        merged.fontSize = Number.isFinite(n) ? Math.min(20, Math.max(12, Math.round(n))) : 14;
        merged.themeMode = ['follow', 'light', 'dark'].includes(merged.themeMode) ? merged.themeMode : 'follow';
        return merged;
    } catch {
        return { ...SILLY_GAME_UI_DEFAULTS };
    }
}
function saveSillyGameUiSettings(patch = {}) {
    const next = { ...getSillyGameUiSettings(), ...patch };
    next.fontFamily = ['st', 'system', 'serif'].includes(next.fontFamily) ? next.fontFamily : 'system';
    next.fontSize = Math.min(20, Math.max(12, Math.round(Number(next.fontSize) || 14)));
    next.themeMode = ['follow', 'light', 'dark'].includes(next.themeMode) ? next.themeMode : 'follow';
    try {
        gameStorage.setItem(SILLY_GAME_UI_SETTINGS_KEY, JSON.stringify(next));
    } catch {
        /* ignore */
    }
    applySillyGameUiSettings();
    return next;
}
function applySillyGameUiSettings() {
    const root = document.getElementById(APP_ID);
    if (!root) return;
    const settings = getSillyGameUiSettings();
    const fontMap = {
        st: 'inherit',
        system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        serif: 'ui-serif, "Songti SC", "SimSun", serif',
    };
    root.style.setProperty('--stgc-font-family', fontMap[settings.fontFamily] || fontMap.system);
    root.style.setProperty('--stgc-font-size', `${settings.fontSize}px`);
    root.dataset.stgcThemeMode = settings.themeMode;
}
