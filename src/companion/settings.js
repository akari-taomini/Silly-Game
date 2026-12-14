async function renderCharacterCompanion(body) {
    try {
        await prepareCompanionHost();
    } catch {
        /* local role settings still available */
    }
    if (!body.isConnected) return;
    const ctx = getCharacterCompanionContext();
    const settings = getCharacterCompanionSettings();
    const activeIndex = getActiveCharacterIndex();
    let current = Number.isInteger(activeIndex) ? ctx?.characters?.[activeIndex] : null;
    let pickedSlots =
        normalizeCompanionSlots(settings.companionSlots) ||
        (Array.isArray(settings.characterIndices)
            ? normalizeCompanionSlots(
                  settings.characterIndices.map((index) => ({ source: 'character', characterIndex: index })),
              )
            : null) ||
        [];
    const panel = el('div', { class: 'stgc-companion-panel' });
    const hero = el('div', { class: 'stgc-companion-hero' });
    hero.append(
        el('div', { class: 'stgc-companion-icon', html: '<i class="fa-solid fa-user-group" aria-hidden="true"></i>' }),
        el('div', {}, [
            el('div', { class: 'stgc-companion-title', text: '角色陪玩' }),
            el('div', {
                class: 'stgc-companion-subtitle',
                text: '多个角色同时加入；普通角色只读简介，世界书条目可作为独立角色。',
            }),
        ]),
    );

    const currentBox = el('div', { class: 'stgc-companion-current' });
    currentBox.append(
        el('div', { class: 'stgc-companion-label', text: ctx?.groupId ? '当前群聊' : '当前酒馆角色' }),
        el('div', {
            class: 'stgc-companion-character-name',
            text: ctx?.groupId ? '多人聊天环境' : current?.name || '尚未选择角色',
        }),
        el('div', {
            class: 'stgc-companion-desc',
            text: ctx?.groupId
                ? '可以从任意角色卡中选择；若某张卡带有角色世界书，还可以只选其中一个条目，把它当成一个独立角色。'
                : '普通角色只读取角色简介，不主动读取世界书。世界书角色需要你手动指定条目。',
        }),
    );

    const options = el('div', { class: 'stgc-companion-options' });
    const charTitleRow = el('div', { class: 'stgc-companion-row stgc-companion-row-title' });
    const charTitle = el('div', { class: 'stgc-companion-character-title' });
    const charToggle = el('button', {
        class: 'menu_button stgc-companion-character-toggle',
        type: 'button',
        'aria-expanded': 'false',
    });
    const charCount = el('small', { class: 'stgc-companion-count', text: `${pickedSlots.length}/3` });
    charToggle.innerHTML = '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i><span>选择陪玩角色</span>';
    charTitle.append(el('span', { class: 'stgc-companion-row-label', text: '参与角色（最多 3 名）' }), charCount);
    charTitleRow.append(charTitle, charToggle);
    options.append(charTitleRow);

    const charPicker = el('div', { class: 'stgc-companion-character-picker collapsed' });
    const charSearchRow = el('div', { class: 'stgc-companion-character-search-row' });
    const charSearch = el('input', {
        class: 'text_pole stgc-companion-character-search',
        type: 'search',
        placeholder: '搜索角色卡 / 世界书条目…',
        'aria-label': '搜索角色卡或世界书条目',
    });
    charSearchRow.append(
        el('i', { class: 'fa-solid fa-magnifying-glass stgc-companion-character-search-icon', 'aria-hidden': 'true' }),
        charSearch,
    );
    charPicker.append(charSearchRow);
    const charGrid = el('div', { class: 'stgc-companion-character-grid stgc-companion-character-grid-rich' });
    const charListStatus = el('div', { class: 'stgc-companion-character-list-status', text: '正在读取角色…' });
    let chars = listCharacterCompanionCharacters();
    const characterItems = [];

    // getContext().characters 在部分酒馆配置/懒加载模式下初始可能为空。
    // 官方上下文提供 getCharacters()，让 Silly Game 主动同步一次角色列表。
    if (!chars.length && typeof ctx?.getCharacters === 'function') {
        charGrid.append(el('div', { class: 'stgc-companion-empty', text: '正在读取酒馆角色列表……' }));
        body.append(panel);
        try {
            await ctx.getCharacters();
        } catch (error) {
            console.warn('[Silly Game] failed to load character list:', error);
        }
        if (!body.isConnected || state.currentGame !== 'characterCompanion') return;
        // getCharacters() 完成后重新读取 context；不要递归 openGame，避免重置其他 UI。
        chars = listCharacterCompanionCharacters();
        current = Number.isInteger(activeIndex) ? getCharacterCompanionContext()?.characters?.[activeIndex] : null;
        currentBox
            .querySelector('.stgc-companion-character-name')
            ?.replaceChildren(document.createTextNode(ctx?.groupId ? '多人聊天环境' : current?.name || '尚未选择角色'));
        charGrid.replaceChildren();
        charListStatus.textContent = chars.length
            ? `已读取 ${chars.length} 张角色卡`
            : '当前酒馆没有读取到角色卡。请刷新酒馆角色列表后，再点这里重试。';
    }
    if (!chars.length) {
        charListStatus.textContent = '当前酒馆没有读取到角色卡。请刷新酒馆角色列表后，再点这里重试。';
        charGrid.append(el('div', { class: 'stgc-companion-empty', text: charListStatus.textContent }));
    } else {
        charListStatus.textContent = `已读取 ${chars.length} 张角色卡`;
    }

    function hasSlot(slot) {
        return pickedSlots.some(
            (item) =>
                item.source === slot.source &&
                item.characterIndex === slot.characterIndex &&
                (slot.source !== 'worldbook' || (item.entryIndex === slot.entryIndex && item.entryId === slot.entryId)),
        );
    }
    function toggleSlot(slot, checked) {
        if (checked) {
            if (!hasSlot(slot) && pickedSlots.length < 3) pickedSlots.push(slot);
        } else {
            pickedSlots = pickedSlots.filter(
                (item) =>
                    !(
                        item.source === slot.source &&
                        item.characterIndex === slot.characterIndex &&
                        (slot.source !== 'worldbook' ||
                            (item.entryIndex === slot.entryIndex && item.entryId === slot.entryId))
                    ),
            );
        }
    }

    // 角色勾选即时写入全局陪玩设置；“保存陪玩设置”仍保留作显式确认。
    // 这样即使用户直接从首页进入 UNO / 斗地主，也不会丢掉刚刚选择的角色。
    function persistPickedCompanionSlots() {
        const saved = saveCharacterCompanionSettings({ companionSlots: normalizeCompanionSlots(pickedSlots) });
        state.characterCompanion = saved;
        if (state.uno?.companion?.enabled) state.uno.companion.settings = { ...saved };
        if (state.doudizhu?.companion?.enabled) state.doudizhu.companion.settings = { ...saved };
        if (state.gomoku?.companion?.enabled) state.gomoku.companion.settings = { ...saved };
        if (state.chess?.companion?.enabled) state.chess.companion.settings = { ...saved };
        if (state.xiangqi?.companion?.enabled) state.xiangqi.companion.settings = { ...saved };
        if (state.go?.companion?.enabled) state.go.companion.settings = { ...saved };
        renderPresetOptions();
        return saved;
    }

    chars.forEach(({ c, index }) => {
        const itemWrap = el('div', { class: 'stgc-companion-character-group' });
        const head = el('div', { class: 'stgc-companion-character-head' });
        // 不直接让 checkbox_label 与世界书按钮共享一整行的点击区域，避免酒馆原生样式造成覆盖/重叠。
        const mainCell = el('div', { class: 'stgc-companion-character-main-cell' });
        const mainLabel = el('div', { class: 'stgc-companion-character-option stgc-companion-main-option' });
        const checkbox = el('input', { type: 'checkbox', class: 'checkbox', id: `stgc-role-check-${index}` });
        const name = String(c.name || `角色 ${index + 1}`);
        const mainSlot = { source: 'character', characterIndex: index };
        checkbox.checked = hasSlot(mainSlot);
        const mainSlotKey = companionSlotIdentityKey(mainSlot);
        const avatarButton = el('button', {
            class: 'stgc-companion-avatar-button',
            type: 'button',
            title: '点击选择陪玩头像',
            'aria-label': `为${name}选择陪玩头像`,
        });
        const avatarImg = el('img', { class: 'stgc-companion-avatar-img', alt: '' });
        const avatarFallback = el('span', { class: 'stgc-companion-avatar-fallback', text: name.slice(0, 1) || '？' });
        avatarButton.append(avatarImg, avatarFallback);
        const syncMainAvatar = () => {
            const src = getCompanionAvatarSourceBySlot(mainSlot, c, getCharacterCompanionSettings());
            avatarFallback.textContent = getCompanionDisplayName(mainSlot, name).slice(0, 1);
            avatarImg.hidden = !src;
            avatarFallback.hidden = !!src;
            if (src) avatarImg.src = src;
            else avatarImg.removeAttribute('src');
        };
        syncMainAvatar();
        const nameLabel = el('label', {
            class: 'stgc-companion-character-option-name',
            for: `stgc-role-check-${index}`,
            text: getCompanionDisplayName(mainSlot, name),
        });
        mainLabel.append(checkbox, avatarButton, nameLabel);
        if (Number.isInteger(activeIndex) && index === activeIndex)
            mainLabel.append(el('em', { class: 'stgc-companion-current-badge', text: '当前' }));
        const avatarInput = el('input', {
            type: 'file',
            accept: 'image/*',
            class: 'stgc-companion-avatar-input',
            hidden: 'hidden',
        });
        avatarButton.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            avatarInput.click();
        });
        avatarInput.addEventListener('change', async () => {
            const file = avatarInput.files?.[0];
            avatarInput.value = '';
            if (!file) return;
            try {
                const dataUrl = await fileToCompressedDataUrl(file);
                const currentSettings = getCharacterCompanionSettings();
                currentSettings.avatarOverrides = {
                    ...(currentSettings.avatarOverrides || {}),
                    [mainSlotKey]: dataUrl,
                };
                saveCharacterCompanionSettings(
                    { avatarOverrides: currentSettings.avatarOverrides },
                    { requirePersistence: true },
                );
                syncMainAvatar();
            } catch (error) {
                notify(error?.message || '头像设置失败', 'Silly Game');
            }
        });
        mainCell.append(avatarInput);
        const wbToggle = el('button', {
            class: 'menu_button stgc-companion-worldbook-toggle',
            type: 'button',
            title: '查看这张卡的世界书条目',
            'aria-label': `查看${name}的世界书条目`,
        });
        wbToggle.innerHTML =
            '<i class="fa-solid fa-book-open" aria-hidden="true"></i><span>世界书</span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
        mainCell.append(mainLabel);
        head.append(mainCell, wbToggle);
        itemWrap.append(head);
        itemWrap.append(
            createIdentityEditor({
                slot: mainSlot,
                character: c,
                fallbackName: name,
                onSaved: () => {
                    nameLabel.textContent = getCompanionDisplayName(mainSlot, name);
                    syncMainAvatar();
                    updateCharacterPicker();
                },
            }),
        );

        const entryBox = el('div', { class: 'stgc-companion-worldbook-list collapsed' });
        entryBox.append(el('div', { class: 'stgc-companion-worldbook-loading', text: '点击世界书按钮读取……' }));
        itemWrap.append(entryBox);
        charGrid.append(itemWrap);
        itemWrap.dataset.characterIndex = String(index);
        itemWrap.dataset.roleName = name;
        const item = { itemWrap, mainLabel, checkbox, name, index, wbToggle, entryBox, loaded: false, entries: [] };
        characterItems.push(item);

        checkbox.addEventListener('change', () => {
            if (checkbox.checked && pickedSlots.length >= 3 && !hasSlot(mainSlot)) {
                checkbox.checked = false;
                return;
            }
            toggleSlot(mainSlot, checkbox.checked);
            persistPickedCompanionSlots();
            updateCharacterPicker();
        });

        wbToggle.addEventListener('click', async () => {
            const willOpen = entryBox.classList.contains('collapsed');
            entryBox.classList.toggle('collapsed', !willOpen);
            wbToggle.querySelectorAll('i').forEach((icon, idx) => {
                if (idx === 2) {
                    icon.classList.toggle('fa-chevron-down', !willOpen);
                    icon.classList.toggle('fa-chevron-up', willOpen);
                }
            });
            if (!willOpen) return;
            if (item.loaded) return;
            item.loaded = true;
            entryBox.replaceChildren(
                el('div', { class: 'stgc-companion-worldbook-loading', text: '正在读取这张角色卡的世界书……' }),
            );
            let loaded = c;
            try {
                loaded = (await ensureCharacterData(index, { includeWorldbook: true })) || c;
            } catch (error) {
                console.warn('[Silly Game] failed to load character worldbook:', error);
                item.loaded = false;
                entryBox.replaceChildren(
                    el('div', { class: 'stgc-companion-worldbook-empty', text: '世界书读取失败，请收起后重新展开。' }),
                );
                return;
            }
            item.entries = normalizeCharacterBookEntries(loaded || c);
            entryBox.replaceChildren();
            item.itemWrap.style.visibility = 'visible';
            item.itemWrap.style.opacity = '1';
            if (!item.entries.length) {
                entryBox.append(
                    el('div', {
                        class: 'stgc-companion-worldbook-empty',
                        text: '这张角色卡没有可作为陪玩角色的启用世界书条目。',
                    }),
                );
                return;
            }
            item.entries.forEach((entry) => {
                const slot = { source: 'worldbook', characterIndex: index, entryIndex: entry.index, entryId: entry.id };
                const row = el('div', { class: 'stgc-companion-worldbook-entry' });
                const cb = el('input', { type: 'checkbox', class: 'checkbox' });
                cb.checked = hasSlot(slot);
                const entryAvatarButton = el('button', {
                    class: 'stgc-companion-entry-avatar-button',
                    type: 'button',
                    title: '点击设置这个世界书角色的头像',
                    'aria-label': `为${entry.title}选择头像`,
                });
                const entryAvatarImg = el('img', { class: 'stgc-companion-entry-avatar-img', alt: '' });
                const entryAvatarFallback = el('span', {
                    class: 'stgc-companion-entry-avatar-fallback',
                    text: entry.title.slice(0, 1) || '？',
                });
                entryAvatarButton.append(entryAvatarImg, entryAvatarFallback);
                const entrySlotKey = companionSlotIdentityKey(slot);
                const syncEntryAvatar = () => {
                    const src = getCompanionAvatarSourceBySlot(slot, loaded || c, getCharacterCompanionSettings());
                    entryAvatarFallback.textContent = getCompanionDisplayName(slot, entry.title).slice(0, 1);
                    entryAvatarImg.hidden = !src;
                    entryAvatarFallback.hidden = !!src;
                    if (src) entryAvatarImg.src = src;
                    else entryAvatarImg.removeAttribute('src');
                };
                syncEntryAvatar();
                const entryAvatarInput = el('input', {
                    type: 'file',
                    accept: 'image/*',
                    class: 'stgc-companion-avatar-input',
                    hidden: 'hidden',
                });
                entryAvatarButton.addEventListener('click', (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    entryAvatarInput.click();
                });
                entryAvatarInput.addEventListener('change', async () => {
                    const file = entryAvatarInput.files?.[0];
                    entryAvatarInput.value = '';
                    if (!file) return;
                    try {
                        const dataUrl = await fileToCompressedDataUrl(file);
                        const currentSettings = getCharacterCompanionSettings();
                        currentSettings.avatarOverrides = {
                            ...(currentSettings.avatarOverrides || {}),
                            [entrySlotKey]: dataUrl,
                        };
                        saveCharacterCompanionSettings(
                            { avatarOverrides: currentSettings.avatarOverrides },
                            { requirePersistence: true },
                        );
                        syncEntryAvatar();
                    } catch (error) {
                        notify(error?.message || '头像设置失败', 'Silly Game');
                    }
                });
                cb.setAttribute('id', `stgc-entry-check-${index}-${entry.index}`);
                const entryNameLabel = el('label', {
                    class: 'stgc-companion-worldbook-entry-name',
                    for: `stgc-entry-check-${index}-${entry.index}`,
                    text: getCompanionDisplayName(slot, entry.title),
                });
                row.append(
                    cb,
                    entryAvatarButton,
                    entryAvatarInput,
                    entryNameLabel,
                    el('small', { text: '1条目=1角色' }),
                );
                row.append(
                    createIdentityEditor({
                        slot,
                        character: loaded || c,
                        fallbackName: entry.title,
                        onSaved: () => {
                            entryNameLabel.textContent = getCompanionDisplayName(slot, entry.title);
                            syncEntryAvatar();
                            updateCharacterPicker();
                        },
                    }),
                );
                entryBox.append(row);
                cb.addEventListener('change', () => {
                    if (cb.checked && pickedSlots.length >= 3 && !hasSlot(slot)) {
                        cb.checked = false;
                        return;
                    }
                    toggleSlot(slot, cb.checked);
                    persistPickedCompanionSlots();
                    updateCharacterPicker();
                });
            });
        });
    });
    charPicker.append(charListStatus, charGrid);
    options.append(charPicker);

    const updateCharacterPicker = () => {
        charCount.textContent = `${pickedSlots.length}/3`;
        const query = charSearch.value.trim().toLocaleLowerCase();
        const selectedRank = new Map();

        characterItems.forEach((item) => {
            const mainPicked = hasSlot({ source: 'character', characterIndex: item.index });
            const worldbookPickedCount = pickedSlots.filter(
                (slot) => slot.source === 'worldbook' && slot.characterIndex === item.index,
            ).length;
            const pinned = mainPicked || worldbookPickedCount > 0;
            selectedRank.set(item.index, pinned ? 0 : 1);

            item.checkbox.checked = mainPicked;
            item.checkbox.disabled = !item.checkbox.checked && pickedSlots.length >= 3;
            item.pinned = pinned;
            item.itemWrap.classList.toggle('is-pinned', pinned);

            let badge = item.itemWrap.querySelector('.stgc-companion-pinned-badge');
            if (!badge) {
                badge = el('em', { class: 'stgc-companion-pinned-badge' });
                item.mainLabel.append(badge);
            }
            if (mainPicked) {
                badge.textContent = '已选';
                badge.hidden = false;
            } else if (worldbookPickedCount > 0) {
                badge.textContent = `已选条目 ${worldbookPickedCount}`;
                badge.hidden = false;
            } else {
                badge.hidden = true;
            }

            const alias = getCompanionDisplayName({ source: 'character', characterIndex: item.index }, item.name);
            const ownMatch =
                !query || item.name.toLocaleLowerCase().includes(query) || alias.toLocaleLowerCase().includes(query);
            let anyEntryMatch = false;
            item.entryBox.querySelectorAll('.stgc-companion-worldbook-entry').forEach((row) => {
                const label =
                    row.querySelector('.stgc-companion-worldbook-entry-name')?.textContent?.toLocaleLowerCase() || '';
                const match = !query || ownMatch || label.includes(query);
                row.hidden = !match;
                if (match) anyEntryMatch = true;
            });
            // 已选角色始终置顶且保留可见，哪怕当前搜索词与它不匹配，方便随时取消。
            item.itemWrap.hidden = !!query && !ownMatch && !anyEntryMatch && !pinned;
            item.entryBox.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
                cb.disabled = !cb.checked && pickedSlots.length >= 3;
            });
        });

        const visibleItems = characterItems
            .slice()
            .sort((a, b) => selectedRank.get(a.index) - selectedRank.get(b.index) || a.index - b.index);
        visibleItems.forEach((item) => charGrid.append(item.itemWrap));
    };
    charSearch.addEventListener('input', updateCharacterPicker);
    charToggle.addEventListener('click', () => {
        const willOpen = charPicker.classList.contains('collapsed');
        charPicker.classList.toggle('collapsed', !willOpen);
        charToggle.setAttribute('aria-expanded', String(willOpen));
        charToggle.classList.toggle('is-open', willOpen);
        const icon = charToggle.querySelector('i');
        icon?.classList.toggle('fa-chevron-down', !willOpen);
        icon?.classList.toggle('fa-chevron-up', willOpen);
        if (willOpen) setTimeout(() => charSearch.focus(), 0);
    });
    updateCharacterPicker();

    const presetRow = el('div', { class: 'stgc-companion-row stgc-companion-preset-row' });
    const presetLabel = el('span', { class: 'stgc-companion-row-label', text: 'AI 生成 API 连接配置' });
    const presetControls = el('div', { class: 'stgc-companion-preset-controls' });
    const presetSelect = el('select', {
        class: 'stgc-select stgc-companion-preset-select',
        'aria-label': 'AI 生成 API 连接配置',
    });
    const presetRefresh = el('button', {
        class: 'stgc-btn stgc-companion-preset-refresh',
        type: 'button',
        title: '重新读取酒馆 API 连接配置',
        'aria-label': '重新读取酒馆 API 连接配置',
    });
    presetRefresh.innerHTML = '<i class="fa-solid fa-rotate" aria-hidden="true"></i>';
    const presetHint = el('div', { class: 'stgc-companion-preset-hint', text: '正在读取酒馆 API 连接配置……' });
    let presetOptions = [];
    const renderPresetOptions = () => {
        const current = normalizeCompanionConnectionSetting(getCharacterCompanionSettings().connectionProfile);
        presetOptions = getCharacterCompanionConnectionProfiles();
        presetSelect.replaceChildren();
        if (!presetOptions.length) {
            presetSelect.append(el('option', { value: '', text: '没有读取到酒馆 API 连接配置' }));
            presetSelect.value = '';
        } else {
            presetOptions.forEach((profile) =>
                presetSelect.append(el('option', { value: profile.id, text: readCompanionConnectionDisplay(profile) })),
            );
            if (!current || !presetOptions.some((profile) => profile.id === current)) {
                presetSelect.prepend(
                    el('option', { value: '', text: current ? '原配置不可用，请重新选择' : '请选择陪玩 API 连接配置' }),
                );
            }
            presetSelect.value = presetOptions.some((profile) => profile.id === current) ? current : '';
        }
        const hasProfiles = presetOptions.length > 0;
        presetRefresh.disabled = false;
        presetRefresh.classList.remove('is-loading');
        presetHint.textContent =
            hostCompat.profileError ||
            (hasProfiles
                ? `已读取 ${presetOptions.length} 个连接配置，独立于当前 RP 使用。${current && !presetSelect.value ? '原配置不可用，请重新选择。' : ''}`
                : '请先在酒馆 API 连接配置中保存配置，再点刷新。');
        if (isTauriTavern())
            presetHint.textContent += ` Tauri Tavern 使用聊天补全配置${hostCompat.hiddenProfiles ? `，已隐藏 ${hostCompat.hiddenProfiles} 个不支持的配置` : ''}。`;
        launchUno.disabled = pickedSlots.length === 0 || !hasProfiles || !presetSelect.value;
        launchDdz.disabled = pickedSlots.length === 0 || !hasProfiles || !presetSelect.value;
    };
    presetControls.append(presetSelect, presetRefresh);
    presetRow.append(presetLabel, presetControls);
    options.append(presetRow, presetHint);

    const rateRow = el('div', { class: 'stgc-companion-row stgc-companion-rate-row' });
    const rateLabelWrap = el('div', { class: 'stgc-companion-rate-label-wrap' });
    rateLabelWrap.append(
        el('span', { class: 'stgc-companion-row-label', text: 'AI 请求速率上限' }),
        el('small', { class: 'stgc-companion-rate-setting-hint', text: '仅影响角色陪玩，不影响正常 RP' }),
    );
    const rateInput = el('input', {
        class: 'text_pole stgc-companion-rate-input',
        type: 'number',
        min: '1',
        max: '60',
        step: '1',
        value: String(getCompanionConfiguredRateLimit()),
        'aria-label': '每分钟最多请求次数',
    });
    const rateSuffix = el('span', { class: 'stgc-companion-rate-suffix', text: '次/分钟' });
    const rateControl = el('div', { class: 'stgc-companion-rate-control' });
    rateControl.append(rateInput, rateSuffix);
    rateRow.append(rateLabelWrap, rateControl);
    options.append(rateRow);

    const rateHint = el('div', { class: 'stgc-companion-rate-status', text: companionRateText('陪玩 API') });
    options.append(rateHint);
    const unsubscribeRate = subscribeCompanionRateStatus((status) => {
        rateHint.textContent =
            status.waitMs > 0
                ? `陪玩 API：本分钟 ${status.used}/${status.limit} · 下一次请求 ${Math.ceil(status.waitMs / 1000)} 秒后`
                : `陪玩 API：本分钟 ${status.used}/${status.limit} · 可以请求`;
    });

    const speakRow = el('div', { class: 'stgc-companion-check stgc-speak-control' });
    const speak = el('input', { type: 'checkbox', class: 'checkbox' });
    speak.checked = settings.speak !== false;
    speak.id = 'stgc-companion-speak-toggle';
    speakRow.append(speak, el('label', { for: speak.id, text: '允许角色在游戏界面附带一句简短台词' }));
    options.append(speakRow);

    const saveCompanion = el('button', { class: 'stgc-btn stgc-companion-save', type: 'button' });
    saveCompanion.innerHTML = '<i class="fa-solid fa-floppy-disk" aria-hidden="true"></i><span>保存陪玩设置</span>';
    const launchUno = el('button', { class: 'stgc-btn stgc-companion-start', type: 'button' });
    launchUno.innerHTML = '<i class="fa-solid fa-layer-group" aria-hidden="true"></i><span>开始 UNO 角色陪玩</span>';
    const launchDdz = el('button', {
        class: 'stgc-btn stgc-companion-start stgc-companion-secondary-start',
        type: 'button',
    });
    launchDdz.innerHTML = '<i class="fa-solid fa-clubs" aria-hidden="true"></i><span>开始斗地主角色陪玩</span>';

    presetRefresh.addEventListener('click', async () => {
        presetRefresh.disabled = true;
        presetRefresh.classList.add('is-loading');
        try {
            await prepareCompanionHost();
        } catch {
            /* render actionable status below */
        }
        if (body.isConnected) renderPresetOptions();
    });
    presetSelect.addEventListener('change', () => {
        saveCharacterCompanionSettings({ connectionProfile: presetSelect.value });
        renderPresetOptions();
    });
    speak.addEventListener('change', () => saveCharacterCompanionSettings({ speak: speak.checked }));
    rateInput.addEventListener('change', () => {
        const value = Math.min(60, Math.max(1, Number(rateInput.value) || COMPANION_DEFAULT_RATE_LIMIT));
        rateInput.value = String(value);
        saveCharacterCompanionSettings({ rateLimitPerMinute: value });
        notifyCompanionRate();
    });
    saveCompanion.addEventListener('click', () => {
        const picked = normalizeCompanionSlots(pickedSlots);
        if (!picked?.length) {
            presetHint.textContent = '至少选择 1 名陪玩角色后才能保存。';
            return;
        }
        const saved = saveCharacterCompanionSettings({
            companionSlots: picked,
            connectionProfile: presetSelect.value,
            speak: speak.checked,
            rateLimitPerMinute: Math.min(60, Math.max(1, Number(rateInput.value) || COMPANION_DEFAULT_RATE_LIMIT)),
        });
        state.characterCompanion = saved;
        // 当前已经打开的牌局/棋局下一次刷新或下一回合会读取这份全局已保存配置。
        if (state.uno?.companion?.enabled) state.uno.companion.settings = { ...saved };
        if (state.doudizhu?.companion?.enabled) state.doudizhu.companion.settings = { ...saved };
        if (state.gomoku?.companion?.enabled) state.gomoku.companion.settings = { ...saved };
        if (state.chess?.companion?.enabled) state.chess.companion.settings = { ...saved };
        if (state.xiangqi?.companion?.enabled) state.xiangqi.companion.settings = { ...saved };
        if (state.go?.companion?.enabled) state.go.companion.settings = { ...saved };
        saveCompanion.classList.add('active');
        saveCompanion.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i><span>已保存</span>';
        presetHint.textContent = `已保存 ${picked.length} 名陪玩角色；新开的对局会使用这套配置，当前棋局也会在下一回合读取最新选择。`;
        window.setTimeout(() => {
            saveCompanion.classList.remove('active');
            saveCompanion.innerHTML =
                '<i class="fa-solid fa-floppy-disk" aria-hidden="true"></i><span>保存陪玩设置</span>';
        }, 1800);
    });
    launchUno.addEventListener('click', () => {
        const picked = normalizeCompanionSlots(pickedSlots);
        if (!picked?.length || !presetSelect.value) return;
        const saved = saveCharacterCompanionSettings({
            companionSlots: picked,
            connectionProfile: presetSelect.value,
            speak: speak.checked,
        });
        state.characterCompanion = saved;
        openGame('uno');
    });
    launchDdz.addEventListener('click', () => {
        const picked = normalizeCompanionSlots(pickedSlots);
        if (!picked?.length || !presetSelect.value) return;
        const saved = saveCharacterCompanionSettings({
            companionSlots: picked,
            connectionProfile: presetSelect.value,
            speak: speak.checked,
        });
        state.characterCompanion = saved;
        openGame('doudizhu');
    });

    panel.append(
        hero,
        currentBox,
        createIdentityEditor(),
        options,
        saveCompanion,
        launchUno,
        launchDdz,
        el('div', {
            class: 'stgc-companion-note',
            html: '<strong>读取规则：</strong>普通角色只读取<strong>角色简介</strong>；不会把 personality、scenario、示例对话或整本世界书塞进提示词。若展开某张卡的“世界书”，你可以单独选择某个启用条目；<strong>一个条目就是一个独立角色</strong>，只发送这个条目的内容。<br><strong>API：</strong>选择的是酒馆保存的 API 连接配置，不跟随当前 RP；RP 用 Pro，打牌可以单独用轻量配置。<br><strong>限流：</strong>可自行设置每分钟最多请求次数（1～60）；请求最短间隔会随上限自动计算，倒计时会显示在界面上。非法行动由 Silly Game 规则引擎拦截，失败后自动回退本地 AI。',
        }),
    );
    if (!panel.isConnected) body.append(panel);
    state.characterCompanionTimer = window.setInterval(() => notifyCompanionRate(), 250);
    const oldCleanup = state.cleanup;
    state.cleanup = () => {
        unsubscribeRate();
        if (state.characterCompanionTimer) clearInterval(state.characterCompanionTimer);
        state.characterCompanionTimer = null;
        oldCleanup?.();
    };
    setTimeout(renderPresetOptions, 100);
    setTimeout(renderPresetOptions, 500);
    setTimeout(renderPresetOptions, 1200);
}
