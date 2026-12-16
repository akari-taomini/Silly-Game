/* ==================== 小农场 ==================== */
function renderFarm(body) {
    state.farm = farmLoad() || farmDefaultState();
    if (!farmIsUnlocked(state.farm.selectedCrop)) state.farm.selectedCrop = 'carrot';
    farmSave();

    const top = el('div', { class: 'stgc-game-toolbar farm-top' });
    const info = el('div', { class: 'stgc-game-info farm-info' });
    const coinPill = el('span', { class: 'stgc-pill' });
    const unlockPill = el('span', { class: 'stgc-pill' });
    info.append(coinPill, unlockPill);
    const seedHint = el('div', {
        class: 'stgc-game-hint farm-seed-hint',
        text: '先选种子，再点空地种下。点已种下的土地，可以浇水、施肥或收获。作物会在你关闭游戏时继续生长。',
    });
    top.append(info);

    const seedRow = el('div', { class: 'farm-seed-row' });
    const field = el('div', { class: 'farm-field', 'aria-label': '农场土地' });
    const actionRow = el('div', { class: 'farm-actions' });
    const selectionText = el('div', { class: 'farm-selection-text', text: '请选择一块土地' });
    const waterBtn = el('button', { class: 'stgc-btn farm-action-btn', type: 'button' });
    waterBtn.innerHTML = '<i class="fa-solid fa-droplet" aria-hidden="true"></i><span>浇水</span>';
    const feedBtn = el('button', { class: 'stgc-btn farm-action-btn', type: 'button' });
    feedBtn.innerHTML = '<i class="fa-solid fa-seedling" aria-hidden="true"></i><span>施肥</span>';
    const harvestBtn = el('button', { class: 'stgc-btn farm-action-btn farm-harvest-btn', type: 'button' });
    harvestBtn.innerHTML = '<i class="fa-solid fa-basket-shopping" aria-hidden="true"></i><span>收获</span>';
    actionRow.append(selectionText, waterBtn, feedBtn, harvestBtn);

    const cropNote = el('div', { class: 'farm-crop-note' });
    const locked = el('details', { class: 'sg-seeds' });
    const collection = el('div', { class: 'farm-seed-row' });
    const legend = el('summary');
    locked.append(legend, collection);
    body.append(top, seedRow, seedHint, field, actionRow, locked, cropNote);

    let selectedPlot = -1;
    const farmEffects = new Map();

    function showFarmEffect(index, kind) {
        const until = Date.now() + 1450;
        farmEffects.set(index, { kind, until });
        drawField();
        window.setTimeout(() => {
            const current = farmEffects.get(index);
            if (current && current.until <= Date.now()) {
                farmEffects.delete(index);
                drawField();
            }
        }, 1500);
    }

    function drawSeedRow() {
        const scroll = seedRow.scrollLeft;
        seedRow.innerHTML = collection.innerHTML = '';
        for (const [id, crop] of Object.entries(FARM_CROPS)) {
            const unlocked = farmIsUnlocked(id);
            const button = el('button', {
                class: `farm-seed-card${state.farm.selectedCrop === id ? ' selected' : ''}${unlocked ? '' : ' locked'}`,
                type: 'button',
            });
            button.innerHTML = unlocked
                ? `<span class="farm-seed-visual farm-crop-${id}" aria-hidden="true">${seedArt(id)}</span><span class="farm-seed-name">${crop.name}</span><span class="farm-seed-price">种子 ${crop.seedCost} · 收获 +${crop.sell}</span>`
                : `<span class="farm-seed-lock" aria-hidden="true">${svgTiny('lock')}</span><span class="farm-seed-name">${crop.name}</span><span class="farm-seed-price">${crop.goal || '赢下' + (FARM_GAME_NAMES[crop.unlock] || '小游戏')}</span>`;
            button.disabled = !unlocked;
            button.addEventListener('click', () => {
                state.farm.selectedCrop = id;
                drawSeedRow();
                drawSelection();
                farmSave();
            });
            (unlocked ? seedRow : collection).append(button);
        }
        seedRow.scrollLeft = scroll;
        locked.hidden = !collection.children.length;
        legend.textContent = '待解锁作物 · ' + collection.children.length;
        const unlockedCount = Object.keys(FARM_CROPS).filter(farmIsUnlocked).length;
        unlockPill.textContent = `作物 ${unlockedCount}/${Object.keys(FARM_CROPS).length}`;
    }

    function drawSelection() {
        const game = state.farm;
        if (selectedPlot < 0 || !game.plots[selectedPlot]) {
            selectionText.textContent = `当前种子：${FARM_CROPS[game.selectedCrop].name}`;
            waterBtn.disabled = true;
            feedBtn.disabled = true;
            harvestBtn.disabled = true;
            cropNote.textContent = '空地直接点一下就能种下当前选中的种子。';
            return;
        }
        const plot = game.plots[selectedPlot];
        const crop = FARM_CROPS[plot.crop];
        const stage = farmStage(plot);
        selectionText.textContent = `第 ${selectedPlot + 1} 块 · ${crop.name} · ${stage.text}`;
        waterBtn.disabled = !!plot.watered || stage.key === 'ripe';
        feedBtn.disabled = !!plot.fertilized || stage.key === 'ripe';
        harvestBtn.disabled = stage.key !== 'ripe';
        cropNote.textContent = `成长进度 ${(farmGrowth(plot) * 100).toFixed(0)}% · ${farmFormatTimeLeft(plot)}${plot.watered ? ' · 已浇水' : ''}${plot.fertilized ? ' · 已施肥' : ''}`;
    }

    function plantPlot(index) {
        const game = state.farm;
        const cropId = game.selectedCrop;
        const crop = FARM_CROPS[cropId];
        if (!farmIsUnlocked(cropId) || game.plots[index]) return;
        if (game.coins < crop.seedCost) {
            notify(`种子不够买啦，需要 ${crop.seedCost} 金币。`, 'Silly Farm');
            return;
        }
        game.coins -= crop.seedCost;
        game.plots[index] = {
            crop: cropId,
            plantedAt: Date.now(),
            watered: false,
            fertilized: false,
        };
        selectedPlot = index;
        farmSave();
        draw();
    }

    function waterSelected() {
        const plot = state.farm.plots[selectedPlot];
        if (!plot || plot.watered || farmStage(plot).key === 'ripe') return;
        const effectIndex = selectedPlot;
        plot.watered = true;
        farmSave();
        showFarmEffect(effectIndex, 'water');
        drawSelection();
        drawInfo();
        drawSeedRow();
    }

    function fertilizeSelected() {
        const plot = state.farm.plots[selectedPlot];
        if (!plot || plot.fertilized || farmStage(plot).key === 'ripe') return;
        const effectIndex = selectedPlot;
        plot.fertilized = true;
        farmSave();
        showFarmEffect(effectIndex, 'fertilizer');
        drawSelection();
        drawInfo();
        drawSeedRow();
    }

    function harvestSelected() {
        const game = state.farm;
        const plot = game.plots[selectedPlot];
        if (!plot || farmStage(plot).key !== 'ripe') return;
        const crop = FARM_CROPS[plot.crop];
        game.coins += crop.sell;
        game.harvested++;
        game.plots[selectedPlot] = null;
        selectedPlot = -1;
        farmSave();
        notify(`收获了 ${crop.name}！+${crop.sell} 金币`, 'Silly Farm');
        draw();
    }

    waterBtn.addEventListener('click', waterSelected);
    feedBtn.addEventListener('click', fertilizeSelected);
    harvestBtn.addEventListener('click', harvestSelected);

    function drawField() {
        field.innerHTML = '';
        state.farm.plots.forEach((plot, index) => {
            const tile = el('button', {
                class: `farm-plot${selectedPlot === index ? ' selected' : ''}${plot ? '' : ' empty'}`,
                type: 'button',
            });
            if (!plot) {
                tile.innerHTML =
                    '<span class="farm-plot-icon" aria-hidden="true">' +
                    sprite(
                        brush('M3 42Q8 30 30 33Q45 27 60 43Q57 55 4 53Z', '#bf8255', '#996040') +
                            brush('M23 43Q10 43 6 35Q21 32 23 43M20 40Q23 25 39 25Q36 39 20 40', '#84bb6b', '#477c57') +
                            brush('M45 12V30M36 21H54', 'none', '#87552c', 5),
                        'sg-sow',
                    ) +
                    '</span><span class="farm-plot-label">空地</span>';
            } else {
                const crop = FARM_CROPS[plot.crop];
                const stage = farmStage(plot);
                const progress = Math.round(farmGrowth(plot) * 100);
                const effect = farmEffects.get(index);
                const effectKind = effect?.kind;
                if (effect && effect.until <= Date.now()) farmEffects.delete(index);
                const activeEffect = farmEffects.get(index);
                tile.innerHTML = `<span class="farm-plant-icon farm-crop-${plot.crop} farm-stage-${stage.key}" aria-hidden="true">${seedArt(plot.crop, stage.key)}</span><span class="farm-plant-name">${crop.name}</span><span class="farm-progress"><span style="width:${progress}%"></span></span><span class="farm-plant-meta">${stage.text} · ${farmFormatTimeLeft(plot)}</span>${activeEffect ? `<span class="farm-action-bubble farm-action-${activeEffect.kind}" aria-hidden="true"><span class="farm-bubble-mark"></span><span>${activeEffect.kind === 'water' ? '水' : '肥'}</span></span>` : ''}`;
                if (plot.watered) tile.classList.add('watered');
                if (plot.fertilized) tile.classList.add('fertilized');
                if (stage.key === 'ripe') tile.classList.add('ripe');
            }
            tile.addEventListener('click', () => {
                if (!state.farm.plots[index]) {
                    plantPlot(index);
                } else {
                    selectedPlot = selectedPlot === index ? -1 : index;
                    drawSelection();
                    drawField();
                }
            });
            field.append(tile);
        });
    }

    function drawInfo() {
        coinPill.textContent = `金币 ${state.farm.coins}`;
    }

    function draw() {
        drawInfo();
        drawSeedRow();
        drawField();
        drawSelection();
    }

    // 让其他小游戏胜利时，可以即时把刚解锁的作物显示在当前农场里。
    refreshFarmSeedRow = drawSeedRow;

    const timer = window.setInterval(() => {
        if (state.currentGame !== 'farm' || !state.farm) return;
        drawField();
        drawSelection();
    }, 1000);

    state.cleanup = () => {
        window.clearInterval(timer);
        farmSave();
        refreshFarmSeedRow = null;
    };

    draw();
}
