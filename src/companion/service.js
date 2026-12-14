/* ==================== 角色陪玩核心 ==================== */
const CHARACTER_COMPANION_SETTINGS_KEY = 'silly-game-character-companion-v3';
const CHARACTER_COMPANION_LEGACY_SETTINGS_KEY = 'silly-game-character-companion-v2';
const CHARACTER_COMPANION_OLD_SETTINGS_KEY = 'silly-game-character-companion-v1';
const COMPANION_RATE_WINDOW_MS = 60_000;
const COMPANION_DEFAULT_RATE_LIMIT = 10;
const CHARACTER_COMPANION_DEFAULTS = Object.freeze({
    companionSlots: null,
    characterIndices: null,
    connectionProfile: '',
    speak: true,
    rateLimitPerMinute: COMPANION_DEFAULT_RATE_LIMIT,
    avatarOverrides: {},
    nameOverrides: {},
    playerProfile: { name: '', avatar: '' },
});

// 角色陪玩 API 频率保护：上限可在界面设置，范围 1~60 次/滚动 60 秒。
// 请求最短间隔会自动按所选上限计算，例如 10 次/分钟 ≈ 6 秒一次。
const companionRateLimiter = {
    timestamps: [],
    lastStartedAt: 0,
    waiters: new Set(),
};

function pruneCompanionRate() {
    const cutoff = Date.now() - COMPANION_RATE_WINDOW_MS;
    companionRateLimiter.timestamps = companionRateLimiter.timestamps.filter((ts) => ts > cutoff);
}

function getCompanionConfiguredRateLimit() {
    try {
        const settings = getCharacterCompanionSettings();
        const value = Number(settings?.rateLimitPerMinute);
        if (Number.isFinite(value)) return Math.min(60, Math.max(1, Math.round(value)));
    } catch {
        /* settings may not be initialized yet */
    }
    return COMPANION_DEFAULT_RATE_LIMIT;
}

function getCompanionMinimumGapMs(limit = getCompanionConfiguredRateLimit()) {
    return Math.ceil(COMPANION_RATE_WINDOW_MS / Math.max(1, limit));
}

function getCompanionRateStatus() {
    pruneCompanionRate();
    const now = Date.now();
    const limit = getCompanionConfiguredRateLimit();
    const minGapMs = getCompanionMinimumGapMs(limit);
    const last = companionRateLimiter.lastStartedAt || 0;
    const gapReadyAt = last ? last + minGapMs : now;
    const windowReadyAt =
        companionRateLimiter.timestamps.length >= limit
            ? companionRateLimiter.timestamps[0] + COMPANION_RATE_WINDOW_MS
            : now;
    const nextAt = Math.max(now, gapReadyAt, windowReadyAt);
    return {
        used: companionRateLimiter.timestamps.length,
        limit,
        minGapMs,
        waitMs: Math.max(0, nextAt - now),
        nextAt,
    };
}

function notifyCompanionRate() {
    const status = getCompanionRateStatus();
    companionRateLimiter.waiters.forEach((cb) => {
        try {
            cb(status);
        } catch {
            /* ignore */
        }
    });
    return status;
}

function subscribeCompanionRateStatus(callback) {
    if (typeof callback !== 'function') return () => {};
    companionRateLimiter.waiters.add(callback);
    callback(getCompanionRateStatus());
    return () => companionRateLimiter.waiters.delete(callback);
}

function companionRateText(prefix = 'AI 请求') {
    const s = getCompanionRateStatus();
    if (s.waitMs > 0) {
        return `${prefix}：本分钟 ${s.used}/${s.limit} · 下一次请求 ${Math.ceil(s.waitMs / 1000)} 秒后`;
    }
    return `${prefix}：本分钟 ${s.used}/${s.limit} · 可以请求`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

async function acquireCompanionRateSlot() {
    while (true) {
        const s = getCompanionRateStatus();
        notifyCompanionRate();
        if (s.waitMs <= 0) {
            const now = Date.now();
            companionRateLimiter.timestamps.push(now);
            companionRateLimiter.lastStartedAt = now;
            notifyCompanionRate();
            return;
        }
        await sleep(Math.min(s.waitMs, 250));
    }
}

function getCharacterCompanionSettings() {
    try {
        const raw = JSON.parse(
            gameStorage.getItem(CHARACTER_COMPANION_SETTINGS_KEY) ||
                gameStorage.getItem(CHARACTER_COMPANION_LEGACY_SETTINGS_KEY) ||
                gameStorage.getItem(CHARACTER_COMPANION_OLD_SETTINGS_KEY) ||
                'null',
        );
        const merged = { ...CHARACTER_COMPANION_DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };

        // v1/v2 -> v3。保留旧的 characterIndices，便于旧存档平滑迁移。
        if (!Array.isArray(merged.companionSlots)) {
            if (Array.isArray(raw?.companionSlots)) merged.companionSlots = raw.companionSlots;
            else if (Array.isArray(raw?.characterIndices)) {
                merged.companionSlots = raw.characterIndices.map((index) => ({
                    source: 'character',
                    characterIndex: Number(index),
                }));
            } else if (Number.isInteger(raw?.characterIndex)) {
                merged.companionSlots = [{ source: 'character', characterIndex: raw.characterIndex }];
            } else merged.companionSlots = null;
        }
        merged.companionSlots = normalizeCompanionSlots(merged.companionSlots);
        merged.characterIndices =
            merged.companionSlots?.filter((slot) => slot.source === 'character').map((slot) => slot.characterIndex) ||
            null;
        merged.connectionProfile = typeof merged.connectionProfile === 'string' ? merged.connectionProfile : '';
        merged.speak = merged.speak !== false;
        merged.avatarOverrides =
            merged.avatarOverrides && typeof merged.avatarOverrides === 'object' ? merged.avatarOverrides : {};
        merged.nameOverrides =
            merged.nameOverrides && typeof merged.nameOverrides === 'object' ? merged.nameOverrides : {};
        merged.playerProfile = normalizeIdentityProfile(merged.playerProfile);
        const configuredRate = Number(merged.rateLimitPerMinute);
        merged.rateLimitPerMinute = Number.isFinite(configuredRate)
            ? Math.min(60, Math.max(1, Math.round(configuredRate)))
            : COMPANION_DEFAULT_RATE_LIMIT;
        return merged;
    } catch {
        return { ...CHARACTER_COMPANION_DEFAULTS, companionSlots: null, characterIndices: null };
    }
}

function normalizeCompanionSlots(slots) {
    if (!Array.isArray(slots)) return null;
    const out = [];
    for (const raw of slots) {
        if (!raw || typeof raw !== 'object') continue;
        const characterIndex = Number(raw.characterIndex ?? raw.index);
        if (!Number.isInteger(characterIndex) || characterIndex < 0) continue;
        const source = raw.source === 'worldbook' ? 'worldbook' : 'character';
        const slot = { source, characterIndex };
        if (source === 'worldbook') {
            slot.entryIndex = Number.isInteger(Number(raw.entryIndex)) ? Number(raw.entryIndex) : -1;
            slot.entryId = raw.entryId != null ? String(raw.entryId) : '';
        }
        const duplicate = out.some(
            (item) =>
                item.source === slot.source &&
                item.characterIndex === slot.characterIndex &&
                (item.source !== 'worldbook' || (item.entryIndex === slot.entryIndex && item.entryId === slot.entryId)),
        );
        if (!duplicate) out.push(slot);
        if (out.length >= 3) break;
    }
    return out.length ? out : null;
}

function saveCharacterCompanionSettings(patch = {}, { requirePersistence = false } = {}) {
    const next = { ...getCharacterCompanionSettings(), ...patch };
    if (Array.isArray(next.companionSlots)) next.companionSlots = normalizeCompanionSlots(next.companionSlots);
    if (!Array.isArray(next.companionSlots) && Array.isArray(next.characterIndices)) {
        next.companionSlots = normalizeCompanionSlots(
            next.characterIndices.map((index) => ({ source: 'character', characterIndex: Number(index) })),
        );
    }
    next.characterIndices = Array.isArray(next.companionSlots)
        ? next.companionSlots.filter((slot) => slot.source === 'character').map((slot) => slot.characterIndex)
        : null;
    next.connectionProfile = typeof next.connectionProfile === 'string' ? next.connectionProfile : '';
    next.speak = next.speak !== false;
    next.avatarOverrides = next.avatarOverrides && typeof next.avatarOverrides === 'object' ? next.avatarOverrides : {};
    next.nameOverrides = next.nameOverrides && typeof next.nameOverrides === 'object' ? next.nameOverrides : {};
    next.playerProfile = normalizeIdentityProfile(next.playerProfile);
    try {
        gameStorage.setItem(CHARACTER_COMPANION_SETTINGS_KEY, JSON.stringify(next));
    } catch {
        if (requirePersistence) throw new Error('保存失败：浏览器存储不可用或空间不足，请缩小头像后重试。');
    }
    return next;
}

function normalizeIdentityProfile(raw = {}) {
    return {
        name: typeof raw?.name === 'string' ? Array.from(raw.name.trim()).slice(0, 40).join('') : '',
        avatar: typeof raw?.avatar === 'string' ? raw.avatar : '',
    };
}
function getPlayerProfile() {
    const profile = normalizeIdentityProfile(getCharacterCompanionSettings().playerProfile);
    return { ...profile, name: profile.name || '你' };
}
function getCompanionDisplayName(slot, fallback, settings = getCharacterCompanionSettings()) {
    return (
        normalizeIdentityProfile({ name: settings.nameOverrides?.[companionSlotIdentityKey(slot)] }).name || fallback
    );
}
function saveIdentityProfile(slot, patch = {}, reset = false) {
    const settings = getCharacterCompanionSettings();
    if (!slot) {
        const playerProfile = reset
            ? { name: '', avatar: '' }
            : normalizeIdentityProfile({ ...settings.playerProfile, ...patch });
        return saveCharacterCompanionSettings({ playerProfile }, { requirePersistence: true });
    }
    const key = companionSlotIdentityKey(slot);
    const nameOverrides = { ...settings.nameOverrides },
        avatarOverrides = { ...settings.avatarOverrides };
    if (reset) {
        delete nameOverrides[key];
        delete avatarOverrides[key];
    } else {
        if (Object.hasOwn(patch, 'name')) {
            const name = normalizeIdentityProfile(patch).name;
            if (name) nameOverrides[key] = name;
            else delete nameOverrides[key];
        }
        if (Object.hasOwn(patch, 'avatar')) {
            if (patch.avatar) avatarOverrides[key] = patch.avatar;
            else delete avatarOverrides[key];
        }
    }
    return saveCharacterCompanionSettings({ nameOverrides, avatarOverrides }, { requirePersistence: true });
}
function createPlayerIdentity() {
    const profile = getPlayerProfile();
    const card = el('div', { class: 'stgc-player-identity', 'aria-label': `玩家：${profile.name}` });
    const avatar = el('div', { class: 'stgc-player-avatar', text: profile.name.slice(0, 1) });
    if (profile.avatar)
        avatar.replaceChildren(el('img', { src: profile.avatar, alt: '', class: 'stgc-player-avatar-img' }));
    card.append(avatar, el('strong', { class: 'stgc-player-name', text: profile.name }), el('small', { text: '玩家' }));
    return card;
}
function createIdentityEditor({ slot = null, character = null, fallbackName = '你', onSaved = () => {} } = {}) {
    const editor = el('details', { class: 'stgc-identity-editor' });
    const summary = el('summary', { text: slot ? '编辑名字与头像' : '我的名字与头像' });
    const fields = el('div', { class: 'stgc-identity-fields' });
    const preview = el('div', { class: 'stgc-identity-preview' });
    const label = el('label', { class: 'stgc-identity-name-label', text: '显示名字' });
    const input = el('input', {
        type: 'text',
        class: 'text_pole',
        maxlength: '40',
        placeholder: fallbackName,
        'aria-label': '自定义显示名字',
    });
    label.append(input);
    const file = el('input', { type: 'file', accept: 'image/*', hidden: 'hidden' });
    const upload = el('button', { type: 'button', class: 'stgc-btn', text: '选择头像' });
    const save = el('button', { type: 'button', class: 'stgc-btn', text: '保存名字与头像' });
    const reset = el('button', { type: 'button', class: 'stgc-btn', text: '恢复默认' });
    const status = el('div', {
        class: 'stgc-identity-status',
        role: 'status',
        text: '保存后用于小游戏，并在刷新后保留。',
    });
    const actions = el('div', { class: 'stgc-identity-actions' }, [upload, save, reset]);
    let draftAvatar = '',
        avatarChanged = false,
        revision = 0;
    const renderPreview = () => {
        preview.replaceChildren();
        if (draftAvatar) preview.append(el('img', { src: draftAvatar, alt: '头像预览' }));
        else preview.append(el('span', { text: (input.value || fallbackName).slice(0, 1) }));
    };
    const refresh = () => {
        const settings = getCharacterCompanionSettings();
        input.value = slot
            ? settings.nameOverrides?.[companionSlotIdentityKey(slot)] || ''
            : settings.playerProfile?.name || '';
        draftAvatar = slot
            ? getCompanionAvatarSourceBySlot(slot, character, settings)
            : settings.playerProfile?.avatar || '';
        avatarChanged = false;
        renderPreview();
    };
    upload.addEventListener('click', () => file.click());
    input.addEventListener('input', () => {
        status.textContent = '有未保存的修改';
        renderPreview();
    });
    file.addEventListener('change', async () => {
        const chosen = file.files?.[0];
        file.value = '';
        if (!chosen) return;
        const request = ++revision;
        save.disabled = true;
        status.textContent = '正在处理头像…';
        try {
            const data = await fileToCompressedDataUrl(chosen);
            if (request !== revision) return;
            draftAvatar = data;
            avatarChanged = true;
            renderPreview();
            status.textContent = '头像已准备好，点击保存即可应用';
        } catch (error) {
            if (request === revision) status.textContent = error?.message || '头像处理失败';
        } finally {
            if (request === revision) save.disabled = false;
        }
    });
    save.addEventListener('click', () => {
        try {
            const patch = { name: input.value };
            if (avatarChanged) patch.avatar = draftAvatar;
            saveIdentityProfile(slot, patch);
            refresh();
            onSaved();
            status.textContent = '已保存';
        } catch (error) {
            status.textContent = error?.message || '保存失败，请重试';
        }
    });
    reset.addEventListener('click', () => {
        try {
            saveIdentityProfile(slot, {}, true);
            revision++;
            save.disabled = false;
            refresh();
            onSaved();
            status.textContent = '已恢复默认并保存';
        } catch (error) {
            status.textContent = error?.message || '保存失败，请重试';
        }
    });
    fields.append(preview, label, file, actions, status);
    editor.append(summary, fields);
    refresh();
    return editor;
}

function companionSlotIdentityKey(slot) {
    if (!slot || typeof slot !== 'object') return '';
    if (slot.source === 'worldbook')
        return `worldbook:${Number(slot.characterIndex)}:${Number(slot.entryIndex)}:${String(slot.entryId || '')}`;
    return `character:${Number(slot.characterIndex)}`;
}
function getCharacterAvatarSource(character) {
    if (!character) return '';
    const raw = typeof character.avatar === 'string' ? character.avatar.trim() : '';
    if (!raw) return '';
    if (/^(data:|blob:|https?:\/\/|\/)/i.test(raw)) return raw;
    const ctx = getCharacterCompanionContext();
    try {
        return typeof ctx?.getThumbnailUrl === 'function' ? ctx.getThumbnailUrl('avatar', raw) || '' : '';
    } catch {
        return '';
    }
}
function getCompanionAvatarSource(companion, settings = getCharacterCompanionSettings()) {
    if (!companion) return '';
    const key = companion.identityKey || companionSlotIdentityKey(companion);
    const custom = settings?.avatarOverrides?.[key];
    return typeof custom === 'string' && custom ? custom : getCharacterAvatarSource(companion.character);
}
function getCompanionAvatarSourceBySlot(slot, character, settings = getCharacterCompanionSettings()) {
    const custom = settings?.avatarOverrides?.[companionSlotIdentityKey(slot)];
    return typeof custom === 'string' && custom ? custom : getCharacterAvatarSource(character);
}
function fileToCompressedDataUrl(file, maxW = 300, maxH = 600) {
    return new Promise((resolve, reject) => {
        if (
            !file ||
            (!String(file.type || '').startsWith('image/') &&
                !(!file.type && /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(file.name || '')))
        ) {
            reject(new Error('请选择图片文件'));
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error || new Error('图片读取失败'));
        reader.onabort = () => reject(new Error('图片读取已取消'));
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => reject(new Error('图片解析失败'));
            image.onload = () => {
                const scale = Math.min(1, maxW / image.naturalWidth, maxH / image.naturalHeight);
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
                const c = canvas.getContext('2d');
                if (!c) {
                    reject(new Error('浏览器不支持图片处理'));
                    return;
                }
                c.drawImage(image, 0, 0, canvas.width, canvas.height);
                try {
                    resolve(canvas.toDataURL('image/webp', 0.82));
                } catch {
                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                }
            };
            image.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
    });
}
function getCharacterCompanionContext() {
    return getSTContext();
}

function listCharacterCompanionCharacters() {
    const ctx = getCharacterCompanionContext();
    if (!Array.isArray(ctx?.characters)) return [];
    return ctx.characters
        .map((c, index) => ({ c, index }))
        .filter(({ c }) => c && typeof c === 'object' && (c.name || c.avatar));
}

function getActiveCharacterIndex() {
    const ctx = getCharacterCompanionContext();
    return Number.isInteger(ctx?.characterId) ? ctx.characterId : null;
}

async function ensureCharacterData(index, { includeWorldbook = false } = {}) {
    const ctx = getCharacterCompanionContext();
    let character = ctx?.characters?.[index];
    if (!character) return null;
    const avatar = character.avatar;
    character = characterDataCache.get(avatar) || character;
    if (includeWorldbook || !(character.description || character.data?.description)) {
        if (typeof ctx.unshallowCharacter === 'function') {
            await deadline(ctx.unshallowCharacter(index), 15000, '角色资料读取超时');
            character = getCharacterCompanionContext()?.characters?.[index] || character;
        } else if (avatar) {
            const full = await hostJson('/api/characters/get', { avatar_url: avatar });
            if (full && typeof full === 'object') character = { ...character, ...full };
        }
        if (avatar) characterDataCache.set(avatar, character);
    }
    if (includeWorldbook) {
        const name = linkedWorldName(character);
        if (name) {
            const book =
                typeof ctx.loadWorldInfo === 'function'
                    ? await deadline(ctx.loadWorldInfo(name), 15000, '世界书读取超时')
                    : await hostJson('/api/worldinfo/get', { name });
            if (book?.entries) linkedWorldbooks.set(name, book);
        }
    }
    return character;
}

function characterCompanionText(character) {
    if (!character) return '';
    // 默认只读取角色简介（description），不主动读取 personality/scenario/示例对话/世界书。
    const name = typeof character.name === 'string' ? character.name.trim() : '';
    const descriptionValue = character.description || character.data?.description;
    const description = typeof descriptionValue === 'string' ? descriptionValue.trim() : '';
    const parts = [];
    if (name) parts.push(`角色名：${name}`);
    if (description) parts.push(`角色简介：${description.slice(0, 6000)}`);
    return parts.join('\n');
}

function getCharacterBook(character) {
    if (!character || typeof character !== 'object') return null;
    character = characterDataCache.get(character.avatar) || character;
    const candidates = [
        linkedWorldbooks.get(linkedWorldName(character)),
        character.character_book,
        character.data?.character_book,
        character.raw?.data?.character_book,
        character.extensions?.character_book,
        character.data?.extensions?.character_book,
    ];
    for (const book of candidates) {
        if (book && typeof book === 'object') return book;
    }
    return null;
}

function normalizeCharacterBookEntries(character) {
    const book = getCharacterBook(character);
    if (!book) return [];
    const rawEntries = Array.isArray(book.entries)
        ? book.entries.map((entry, index) => ({ entry, index }))
        : book.entries && typeof book.entries === 'object'
          ? Object.entries(book.entries).map(([key, entry], index) => ({ entry, index, key }))
          : [];
    return rawEntries
        .map(({ entry, index, key }) => {
            if (!entry || typeof entry !== 'object') return null;
            const enabled = entry.enabled !== false && entry.disable !== true;
            const content = typeof entry.content === 'string' ? entry.content.trim() : '';
            const keys = Array.isArray(entry.keys) ? entry.keys.filter((v) => typeof v === 'string') : [];
            const legacyKeys = Array.isArray(entry.key)
                ? entry.key.filter((v) => typeof v === 'string')
                : typeof entry.key === 'string'
                  ? [entry.key]
                  : [];
            const id = entry.uid ?? entry.id ?? key ?? `entry-${index}`;
            const title = String(
                entry.name ?? entry.comment ?? entry.memo ?? keys[0] ?? legacyKeys[0] ?? `条目 ${index + 1}`,
            ).trim();
            if (!enabled || !content) return null;
            return { id: String(id), index, title: title || `条目 ${index + 1}`, content };
        })
        .filter(Boolean);
}

function resolveWorldbookEntry(characterIndex, entryIndex, entryId) {
    const ctx = getCharacterCompanionContext();
    const character = ctx?.characters?.[characterIndex];
    const entries = normalizeCharacterBookEntries(character);
    return (
        entries.find((entry) => entry.id === String(entryId || '')) ||
        entries.find((entry) => entry.index === Number(entryIndex)) ||
        null
    );
}

function resolveCharacterCompanions(settings = getCharacterCompanionSettings(), max = 3) {
    const ctx = getCharacterCompanionContext();
    const activeIndex = Number.isInteger(ctx?.characterId) ? ctx.characterId : null;
    let slots = Array.isArray(settings.companionSlots) ? settings.companionSlots : null;
    if (!slots && Array.isArray(settings.characterIndices)) {
        slots = settings.characterIndices.map((index) => ({ source: 'character', characterIndex: Number(index) }));
    }
    if (!slots && Number.isInteger(activeIndex)) slots = [{ source: 'character', characterIndex: activeIndex }];
    return (slots || [])
        .slice(0, max)
        .map((slot) => {
            if (slot.source === 'worldbook') {
                const entry = resolveWorldbookEntry(slot.characterIndex, slot.entryIndex, slot.entryId);
                const base = ctx?.characters?.[slot.characterIndex];
                if (!entry || !base) return null;
                return {
                    source: 'worldbook',
                    characterIndex: slot.characterIndex,
                    entryIndex: entry.index,
                    entryId: entry.id,
                    name: getCompanionDisplayName(slot, entry.title, settings),
                    sourceCharacterName: base.name || `角色 ${slot.characterIndex + 1}`,
                    active: slot.characterIndex === activeIndex,
                    character: base,
                    entry,
                    identityKey: companionSlotIdentityKey(slot),
                    avatar: getCompanionAvatarSourceBySlot(slot, base, settings),
                    promptText: `角色名：${entry.title}\n角色设定：${entry.content.slice(0, 6000)}`,
                };
            }
            const character = ctx?.characters?.[slot.characterIndex];
            if (!character) return null;
            return {
                source: 'character',
                characterIndex: slot.characterIndex,
                name: getCompanionDisplayName(slot, character.name || `角色 ${slot.characterIndex + 1}`, settings),
                active: slot.characterIndex === activeIndex,
                character,
                identityKey: companionSlotIdentityKey(slot),
                avatar: getCompanionAvatarSourceBySlot(slot, character, settings),
                promptText: characterCompanionText(character),
            };
        })
        .filter(Boolean);
}

function resolveCharacterCompanion(settings = getCharacterCompanionSettings()) {
    return resolveCharacterCompanions(settings, 1)[0] || null;
}

function resolveCharacterCompanionForPlayer(g, playerIndex) {
    if (!g?.companion?.enabled || playerIndex < 1 || playerIndex > 3) return null;
    const settings = getLiveCompanionSettings(g);
    const companions = resolveCharacterCompanions(settings, 3);
    return companions[playerIndex - 1] || null;
}

function unoPlayerName(g, playerIndex) {
    if (playerIndex === 0) return getPlayerProfile().name;
    return resolveCharacterCompanionForPlayer(g, playerIndex)?.name || `AI ${playerIndex}`;
}

// 角色陪玩使用 SillyTavern 的“API 连接配置（Connection Profiles）”，
// 而不是当前 RP 正在使用的聊天补全预设。
// 通过 ConnectionManagerRequestService 可直接路由到指定配置，不切换全局 RP 连接。
function getCharacterCompanionConnectionService() {
    const ctx = getCharacterCompanionContext();
    try {
        return ctx?.ConnectionManagerRequestService || hostCompat.connectionService || null;
    } catch {
        return null;
    }
}

function getCharacterCompanionConnectionProfiles() {
    const service = getCharacterCompanionConnectionService();
    hostCompat.profileError = '';
    hostCompat.hiddenProfiles = 0;
    if (!service?.getSupportedProfiles || !service?.sendRequest) {
        hostCompat.profileError = '陪玩连接服务尚未就绪，请点刷新；旧版应用可能需要升级。';
        return [];
    }
    try {
        const context = getSTContext();
        if (context?.extensionSettings?.disabledExtensions?.includes('connection-manager'))
            throw new Error('Connection Manager is not available');
        const rawProfiles = context?.extensionSettings?.connectionManager?.profiles;
        const profiles =
            Array.isArray(rawProfiles) && typeof service.isProfileSupported === 'function'
                ? rawProfiles.filter((profile) => {
                      try {
                          return service.isProfileSupported(profile);
                      } catch {
                          return false;
                      }
                  })
                : service.getSupportedProfiles();
        if (!Array.isArray(profiles)) return [];
        return profiles
            .filter((profile) => {
                if (!profile?.id) return false;
                if (isTauriTavern()) {
                    let api;
                    try {
                        api =
                            getSTContext()?.CONNECT_API_MAP?.[profile.api] ||
                            (typeof service.validateProfile === 'function' ? service.validateProfile(profile) : null);
                    } catch {
                        hostCompat.hiddenProfiles++;
                        return false;
                    }
                    if (api?.selected !== 'openai') {
                        hostCompat.hiddenProfiles++;
                        return false;
                    }
                }
                return true;
            })
            .map((profile) => ({
                id: String(profile.id),
                name: String(profile.name || profile.id),
                api: String(profile.api || ''),
                model: String(profile.model || ''),
            }));
    } catch (error) {
        hostCompat.profileError = companionErrorMessage(error);
        return [];
    }
}

function normalizeCompanionConnectionSetting(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function findCompanionConnectionProfile(settings = getCharacterCompanionSettings()) {
    const id = normalizeCompanionConnectionSetting(settings.connectionProfile);
    if (!id) return null;
    return getCharacterCompanionConnectionProfiles().find((profile) => profile.id === id) || null;
}

function readCompanionConnectionDisplay(profile) {
    if (!profile) return '';
    return profile.model ? `${profile.name} · ${profile.model}` : profile.name;
}

async function generateViaCharacterCompanionProfile(profileId, prompt, maxTokens = 220) {
    await prepareCompanionHost();
    const service = getCharacterCompanionConnectionService();
    if (!service?.sendRequest) throw new Error('陪玩连接服务不可用，请启用连接管理器或升级酒馆。');
    if (!getCharacterCompanionConnectionProfiles().some((profile) => profile.id === String(profileId))) {
        throw new Error(hostCompat.profileError || '该连接配置不可用；Tauri Tavern 请使用聊天补全配置。');
    }
    await acquireCompanionRateSlot();
    const controller = new AbortController();
    let timer;
    let expire;
    const timedOut = new Promise((_, reject) => {
        expire = () => {
            controller.abort();
            reject(new Error('陪玩请求超时'));
        };
        timer = setTimeout(expire, 90000);
    });
    const request = { expiresAt: Date.now() + 90000, expire };
    activeCompanionRequests.add(request);
    try {
        const response = await Promise.race([
            service.sendRequest(String(profileId), prompt, maxTokens, {
                stream: false,
                extractData: true,
                includePreset: true,
                includeInstruct: false,
                signal: controller.signal,
            }),
            timedOut,
        ]);
        if (Date.now() >= request.expiresAt) throw new Error('陪玩请求超时');
        const content =
            typeof response === 'string' ? response : (response?.content ?? response?.choices?.[0]?.message?.content);
        const text =
            typeof content === 'string'
                ? content
                : Array.isArray(content)
                  ? content
                        .filter((part) => part?.type === 'text')
                        .map((part) => part.text || '')
                        .join('\n')
                  : '';
        if (!text.trim()) throw new Error('API 没有返回可用文本');
        return text;
    } catch (error) {
        const message = companionErrorMessage(error);
        notify(message, '角色陪玩');
        throw new Error(message, { cause: error });
    } finally {
        clearTimeout(timer);
        activeCompanionRequests.delete(request);
    }
}

async function generateCharacterCompanionWithSelectedProfile(settings, prompt, maxTokens = 220) {
    await prepareCompanionHost();
    const profile = findCompanionConnectionProfile(settings);
    if (!profile) {
        notify(hostCompat.profileError || '已选 API 配置不可用，请在角色陪玩中重新选择。', '角色陪玩');
        throw new Error('未选择有效的 Silly Game API 连接配置。请在“角色陪玩”中选择一个酒馆 API 连接配置。');
    }
    return generateViaCharacterCompanionProfile(profile.id, prompt, maxTokens);
}

function companionGameSnapshot(g, p = 1) {
    return {
        game: 'UNO',
        playerIndex: p,
        playerName: unoPlayerName(g, p),
        currentPlayer: g.current,
        currentColor: g.currentColor,
        topCard: g.discard.at(-1),
        direction: g.direction === 1 ? '顺时针' : '逆时针',
        yourHand: g.hands[p],
        handCounts: g.hands.map((hand, index) => ({
            player: index,
            name: unoPlayerName(g, index),
            count: hand.length,
        })),
        lastMessage: g.message || '',
        drawnThisTurn: !!g.drawnThisTurn,
        drawnCardIndex: Number.isInteger(g.drawnCardIndex) ? g.drawnCardIndex : -1,
    };
}

function parseStructuredResult(result) {
    if (!result) return null;
    if (typeof result === 'object') return result;
    const text = String(result).trim();
    try {
        return JSON.parse(text);
    } catch {
        /* fall through */
    }
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
        return JSON.parse(match[0]);
    } catch {
        return null;
    }
}

function normalizeCompanionUnoAction(action) {
    if (!action || typeof action !== 'object') return null;
    const normalized = {
        action: typeof action.action === 'string' ? action.action.trim().toLowerCase() : '',
        cardIndex: Number.isInteger(Number(action.cardIndex)) ? Number(action.cardIndex) : -1,
        color: typeof action.color === 'string' ? action.color.trim().toLowerCase() : '',
        speech: typeof action.speech === 'string' ? action.speech.trim().slice(0, 160) : '',
    };
    if (!['play', 'draw', 'pass'].includes(normalized.action)) return null;
    if (normalized.cardIndex < -1 || normalized.cardIndex > 30) return null;
    if (normalized.color && !UNO_COLORS.includes(normalized.color)) return null;
    return normalized;
}

async function generateCharacterCompanionAction({ gameSnapshot, companion, settings }) {
    const ctx = getCharacterCompanionContext();
    if (!ctx) throw new Error('无法取得 SillyTavern 上下文');
    const loadedCharacter = await ensureCharacterData(companion.characterIndex);
    if (loadedCharacter) companion.character = loadedCharacter;
    if (companion.source === 'character') companion.promptText = characterCompanionText(companion.character);
    const cardText = companion.promptText || '';

    const legalCheckGame = {
        discard: [gameSnapshot.topCard],
        currentColor: gameSnapshot.currentColor,
        hands: [gameSnapshot.yourHand],
    };
    const rawLegalActions = unoLegalActions(
        legalCheckGame,
        0,
        gameSnapshot.drawnThisTurn ? gameSnapshot.drawnCardIndex : -1,
    );
    const legalActions = rawLegalActions.map((item) => ({
        ...item,
        card: item.card
            ? item.card.type === 'wild' || item.card.type === 'wild4'
                ? item.card.type
                : `${item.card.color}:${item.card.type}`
            : undefined,
    }));

    const roleInstruction = [
        '【Silly Game 角色陪玩协议】',
        '你现在正在作为指定角色参加 SillyTavern 的 UNO 游戏。',
        '你是游戏中的一名玩家，不是裁判，也不是规则制定者。',
        '游戏规则、手牌、轮次、胜负完全由 Silly Game 决定；你绝不能自行修改它们。',
        '你只能从系统给出的“允许行动”中选择一个。不得虚构不存在的手牌、牌面、资源或对局状态。',
        '角色人格只能影响你的策略偏好和说话方式，绝不能突破游戏规则。',
        '',
        '【必须遵守的输出格式】',
        '只输出一个 JSON 对象，不要 Markdown，不要代码围栏，不要解释。',
        '格式：{"action":"play|draw|pass","cardIndex":数字,"color":"red|yellow|green|blue|","speech":"一句很短的角色台词"}',
        'play 时 cardIndex 必须是自己手牌数组下标；draw/pass 时 cardIndex 必须为 -1。',
        '普通牌的 color 必须为空字符串；只有 wild/wild4 才需要选择红/黄/绿/蓝。',
        'speech 可以为空字符串，最多一句短台词。',
        '',
        `【你的角色】\n${companion.name}\n${cardText || '（角色卡没有可读取的人物描述，请保持自然、克制的桌游语气。）'}`,
        `【当前局面】\n${JSON.stringify(gameSnapshot)}`,
        `【当前允许行动】\n${JSON.stringify(legalActions)}`,
        '请选择一个合法行动。优先考虑局面和角色性格，不要为了台词而故意违反规则。',
    ].join('\n');

    const selectedSettings = settings || getCharacterCompanionSettings();
    const generateOnce = async (prompt) => {
        // 直接通过 ConnectionManagerRequestService 路由到选中的 API 连接配置，
        // 不切换当前 RP 的全局连接。
        const result = await generateCharacterCompanionWithSelectedProfile(selectedSettings, prompt, 220);
        const parsed = normalizeCompanionUnoAction(parseStructuredResult(result));
        if (!parsed) throw new Error('角色返回的 UNO 行动不是有效的 JSON 动作');
        return parsed;
    };

    try {
        return await generateOnce(roleInstruction);
    } catch (firstError) {
        // 只有“格式/动作非法”时重试；网络超时等错误直接交给上层本地 AI 回退。
        const message = String(firstError?.message || '');
        if (!/JSON|动作|action/i.test(message)) throw firstError;
        const retryPrompt = `${roleInstruction}\n\n【纠正】上一次输出没有通过解析。请只输出合法 JSON；不要解释，不要 Markdown。action 必须是 play、draw 或 pass，cardIndex 必须是允许行动里的索引。`;
        return await generateOnce(retryPrompt);
    }
}

function applyCompanionSpeech(g, companion, text) {
    const speech = typeof text === 'string' ? text.trim().slice(0, 160) : '';
    if (!speech) return;
    g.message = `${companion.name}：“${speech}”`;
}

async function unoCompanionTurn(g, onUpdate) {
    if (!g || g.over || g.current === 0 || !g.companion?.enabled || g.companionThinking) return;
    const session = state.unoSession;
    const isActive = () => state.uno === g && state.currentGame === 'uno' && state.unoSession === session;
    const p = g.current;
    const companion = resolveCharacterCompanionForPlayer(g, p);
    if (!companion) {
        unoAiTurn(g, onUpdate);
        return;
    }
    const settings = getLiveCompanionSettings(g);
    g.companionThinking = true;
    g.message = `${companion.name} 正在思考…`;
    onUpdate();
    try {
        const action = await generateCharacterCompanionAction({
            companion,
            settings,
            gameSnapshot: companionGameSnapshot(g, p),
        });
        if (!isActive()) return;
        const hand = g.hands[p] || [];
        const validPlayables = hand
            .map((card, index) => ({ card, index }))
            .filter(({ card }) => unoPlayable(card, g, p));

        let didAct = false;
        if (action.action === 'play') {
            const index = Number(action.cardIndex);
            const card = hand[index];
            if (card && unoPlayable(card, g, p)) {
                const chosenColor =
                    card.color === 'wild' || card.color === 'wild4'
                        ? UNO_COLORS.includes(action.color)
                            ? action.color
                            : unoBestWildColor(hand)
                        : null;
                didAct = unoApplyPlay(g, p, index, chosenColor);
            }
        } else if (action.action === 'draw') {
            unoAddDraw(g, p, 1);
            const drawnIndex = g.hands[p].length - 1;
            const drawn = g.hands[p][drawnIndex];
            g.message =
                drawn && unoPlayable(drawn, g, p)
                    ? `${companion.name} 摸到了一张可以出的牌`
                    : `${companion.name} 摸了 1 张牌`;
            if (drawn && unoPlayable(drawn, g, p)) {
                const secondAction = await generateCharacterCompanionAction({
                    companion,
                    settings,
                    gameSnapshot: companionGameSnapshot(g, p),
                }).catch(() => null);
                if (!isActive()) return;
                if (secondAction?.action === 'play' && Number(secondAction.cardIndex) === drawnIndex) {
                    const chosenColor =
                        drawn.color === 'wild' || drawn.color === 'wild4'
                            ? UNO_COLORS.includes(secondAction.color)
                                ? secondAction.color
                                : unoBestWildColor(g.hands[p])
                            : null;
                    didAct = unoApplyPlay(g, p, drawnIndex, chosenColor);
                }
            }
            if (!didAct) {
                g.current = unoNextIndex(g);
                g.message = `${companion.name} 摸牌后过牌`;
                g.drawnThisTurn = false;
                g.drawnCardIndex = -1;
                didAct = true;
            }
        } else if (action.action === 'pass') {
            g.current = unoNextIndex(g);
            g.message = `${companion.name} 选择过牌`;
            g.drawnThisTurn = false;
            g.drawnCardIndex = -1;
            didAct = true;
        }

        if (!didAct && validPlayables.length) {
            validPlayables.sort((a, b) => UNO_CARD_WEIGHT[b.card.type] - UNO_CARD_WEIGHT[a.card.type]);
            const pick = validPlayables[0];
            const color = pick.card.color === 'wild' || pick.card.color === 'wild4' ? unoBestWildColor(hand) : null;
            unoApplyPlay(g, p, pick.index, color);
            g.message = `${companion.name} 思考了一下，选择了一个稳妥的出法`;
        }

        g.companionSpeech = settings.speak !== false && action.speech ? { player: p, text: action.speech } : null;
        if (settings.speak !== false && action.speech && !g.over) {
            applyCompanionSpeech(g, companion, action.speech);
        }
        g.companionThinking = false;
        unoSave(g);
        onUpdate();
    } catch (error) {
        if (!isActive()) return;
        console.warn('[Silly Game] character companion UNO generation failed:', error);
        g.companionThinking = false;
        g.message = `${companion.name} 暂时没想好怎么出，交给本地 AI 帮它完成这一回合`;
        const hand = g.hands[p] || [];
        let playable = hand.map((c, i) => ({ c, i })).filter((x) => unoPlayable(x.c, g, p));
        if (!playable.length) {
            unoAddDraw(g, p, 1);
            const drawn = g.hands[p].at(-1);
            if (drawn && unoPlayable(drawn, g, p)) playable = [{ c: drawn, i: g.hands[p].length - 1 }];
        }
        if (playable.length) {
            playable.sort((a, b) => UNO_CARD_WEIGHT[b.c.type] - UNO_CARD_WEIGHT[a.c.type]);
            const pick = playable[0];
            unoApplyPlay(
                g,
                p,
                pick.i,
                pick.c.color === 'wild' || pick.c.color === 'wild4' ? unoBestWildColor(hand) : null,
            );
        } else {
            g.current = unoNextIndex(g);
        }
        unoSave(g);
        onUpdate();
    }

    if (isActive() && !g.over && g.current !== 0) {
        state.unoTimer = setTimeout(() => {
            if (!isActive()) return;
            const nextCompanion = g.companion?.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
            if (nextCompanion) unoCompanionTurn(state.uno, onUpdate);
            else unoAiTurn(state.uno, onUpdate);
        }, 1100);
    }
}

/* ==================== 斗地主角色决策 ==================== */
function doudizhuCardLabel(card) {
    const rank = card?.rank;
    const names = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 15: '2', 16: '小王', 17: '大王' };
    return `${names[rank] || rank}${card?.suit || ''}`;
}

function doudizhuCompactMove(move) {
    if (!move) return '过牌';
    return move.cards.map(doudizhuCardLabel).join(' ');
}

async function generateCharacterDoudizhuAction({ gameSnapshot, companion, settings }) {
    const loadedCharacter = await ensureCharacterData(companion.characterIndex);
    if (loadedCharacter) companion.character = loadedCharacter;
    if (companion.source === 'character') companion.promptText = characterCompanionText(companion.character);
    const roleText = companion.promptText || `角色名：${companion.name}`;
    const legalMoves = Array.isArray(gameSnapshot.legalMoves) ? gameSnapshot.legalMoves : [];
    const roleInstruction = [
        '【Silly Game 角色陪玩协议】',
        '你正在作为指定角色参加 Silly Game 的斗地主。你是玩家，不是裁判。',
        '默认只参考角色简介；如果这是“世界书条目角色”，只参考当前选中的那个条目，绝不读取同一本世界书的其他条目。',
        '游戏引擎负责所有规则、手牌、轮次、身份和胜负；你不能修改这些信息。',
        '只能从系统提供的合法行动列表中选择一个。不能虚构手牌、不能替其他玩家出牌。',
        '',
        '【输出】只输出 JSON，不要 Markdown、解释或代码围栏。',
        '{"action":"play|pass","cardIndices":[数字数组],"speech":"一句很短的角色台词"}',
        'play 时 cardIndices 必须完全来自某一个合法行动的牌下标；pass 时 cardIndices 必须为 []。',
        '',
        `【你的角色】\n${roleText || '没有可读取的角色简介，请保持自然的桌游语气。'}`,
        `【当前局面】\n${JSON.stringify(gameSnapshot)}`,
        `【允许行动】\n${JSON.stringify(legalMoves)}`,
        '优先根据局势与角色风格选择，不要为了台词故意打出非法组合。',
    ].join('\n');
    const generateOnce = async (prompt) => {
        const result = await generateCharacterCompanionWithSelectedProfile(
            settings || getCharacterCompanionSettings(),
            prompt,
            220,
        );
        const parsed = parseStructuredResult(result);
        if (!parsed || typeof parsed !== 'object') throw new Error('角色返回的斗地主行动不是有效 JSON');
        const action = String(parsed.action || '')
            .trim()
            .toLowerCase();
        const cardIndices = Array.isArray(parsed.cardIndices)
            ? parsed.cardIndices.map(Number).filter(Number.isInteger)
            : [];
        if (!['play', 'pass'].includes(action)) throw new Error('斗地主 action 非法');
        return {
            action,
            cardIndices: [...new Set(cardIndices)],
            speech: typeof parsed.speech === 'string' ? parsed.speech.trim().slice(0, 160) : '',
        };
    };
    try {
        return await generateOnce(roleInstruction);
    } catch (error) {
        if (!/JSON|行动|action/i.test(String(error?.message || ''))) throw error;
        return await generateOnce(
            `${roleInstruction}\n\n【纠正】上一次输出无法解析。只输出符合指定格式的 JSON，cardIndices 必须来自允许行动。`,
        );
    }
}
